import type { StandardSchemaV1 } from "@standard-schema/spec";
import type { HTMLFormAttributes } from "svelte/elements";
import { mapProblemDetails } from "./problem-details.js";
import { check } from "./schema.js";
import type {
  FormBackend,
  FormBackendHooks,
  FormErrorMapper,
  FormIssue,
  FormSettings,
  FormSubmitOutcome,
  FormValidationScope,
} from "./types.js";

export interface FunctionBackendOptions<Values, Result> {
  submit: (values: Values) => Result | Promise<Result>;
  schema?: StandardSchemaV1<Values, unknown> | undefined;
  mapError?: FormErrorMapper | undefined;
}

const none: readonly FormIssue[] = [];

function ignore(): void {
  // Who asked for the validation hears of its failure. The next one starts all the same.
}

function under(path: string, issue: FormIssue): boolean {
  return issue.path === path || issue.path?.startsWith(`${path}.`) === true;
}

/** The backend of `createForm`: it submits by calling a function, with the values as they are. */
export class FunctionBackend<Values, Result> implements FormBackend<Values, Result> {
  readonly clientValidation: boolean;
  readonly serverValidation = false;
  readonly keepsServerIssues = true;
  readonly submitsNatively = false;

  readonly #options: FunctionBackendOptions<Values, Result>;
  #settings: FormSettings | undefined;
  // The two kinds apart: only the schema's say whether the browser's rules pass.
  #client = $state.raw(none);
  #server = $state.raw(none);
  #all = { client: none, server: none, list: none };
  #queue: Promise<unknown> = Promise.resolve();
  // A reset lets go of the submission on its way: its answer installs nothing.
  #sent = 0;

  constructor(options: FunctionBackendOptions<Values, Result>) {
    this.#options = options;
    this.clientValidation = options.schema !== undefined;
  }

  formAttributes(hooks: FormBackendHooks): HTMLFormAttributes {
    return {
      method: "post",
      novalidate: true,
      onsubmit: (event) => {
        event.preventDefault();
        void hooks.onsubmit();
      },
    };
  }

  fieldName(path: string): string {
    return path;
  }

  setValue(): void {
    // The controller's copy is the only one.
  }

  validate(_scope: FormValidationScope, values: Values): Promise<void> {
    const { schema } = this.#options;
    if (schema === undefined) return Promise.resolve();
    const run = this.#queue.then(async () => {
      this.#client = await check(schema, values);
    });
    this.#queue = run.catch(ignore);
    return run;
  }

  issues(): readonly FormIssue[] {
    // The list is handed out again while both kinds are what they were: a reader sees no change.
    if (this.#all.client !== this.#client || this.#all.server !== this.#server) {
      const [client, server] = [this.#client, this.#server];
      this.#all = { client, server, list: [...client, ...server] };
    }
    return this.#all.list;
  }

  get clientValid(): boolean {
    return this.#client.length === 0;
  }

  dismissServerIssues(path: string): void {
    const left = this.#server.filter((issue) => !under(path, issue));
    if (left.length !== this.#server.length) this.#server = left;
  }

  async submit(values: Values): Promise<FormSubmitOutcome<Result>> {
    const sent = this.#sent;
    if (this.#server.length > 0) this.#server = none;
    try {
      return { status: "success", result: await this.#options.submit(values) };
    } catch (error) {
      const mapError = this.#options.mapError ?? this.#settings?.mapError ?? mapProblemDetails;
      const issues = mapError(error);
      if (issues === null || issues.length === 0) throw error;
      if (sent === this.#sent) this.#server = issues;
      return { status: "rejected", cause: error };
    }
  }

  reset(): void {
    this.#sent += 1;
    if (this.#server.length > 0) this.#server = none;
  }

  connect(settings: FormSettings): void {
    this.#settings = settings;
  }
}
