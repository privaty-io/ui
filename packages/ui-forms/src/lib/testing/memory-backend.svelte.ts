import { tick } from "svelte";
import { createAttachmentKey } from "svelte/attachments";
import type { HTMLFormAttributes } from "svelte/elements";
import { readDocument, type Named } from "../backend/read-document.js";
import type {
  FormBackend,
  FormBackendHooks,
  FormIssue,
  FormSubmitOutcome,
  FormValidationScope,
  FormValueKind,
} from "../backend/types.js";
import { writeAt } from "../controller/values.js";

type Later<Answer> = Answer | Promise<Answer>;

/** What a fake server makes of a submission: a result, or the issues it refuses the data for. */
export type FakeAnswer<Result> = Result | { issues: readonly FormIssue[] };

export interface MemoryBackendOptions<Values, Result> {
  like: "function" | "sveltekit";
  clientValidation: boolean;
  hold: boolean;
  onvalidate?:
    | ((scope: FormValidationScope, values: Partial<Values>) => Later<readonly FormIssue[]>)
    | undefined;
  onsubmit?: ((values: Partial<Values>) => Later<FakeAnswer<Result>>) | undefined;
}

const none: readonly FormIssue[] = [];

function ignore(): void {
  // Who asked for the validation hears of its failure. The next one starts all the same.
}

function under(path: string, issue: FormIssue): boolean {
  return issue.path === path || issue.path?.startsWith(`${path}.`) === true;
}

function refusalOf(answer: unknown): readonly FormIssue[] | null {
  if (typeof answer !== "object" || answer === null || !("issues" in answer)) return null;
  const { issues } = answer;
  if (!Array.isArray(issues) || issues.length === 0) return null;
  return issues.map((issue: FormIssue) => issue);
}

/**
 * The backend of `fakeForm`: no server, and a test decides what one would have said. It keeps
 * to the contract as the backend it is `like` does: the flags, where a server's issue leaves,
 * and whether it sends the values it is handed or what the document holds.
 */
export class MemoryBackend<Values, Result> implements FormBackend<Values, Result> {
  readonly clientValidation: boolean;
  readonly serverValidation: boolean;
  readonly keepsServerIssues = true;
  readonly submitsNatively: boolean;
  /** The scope of every validation that was asked for, and what each submission sent. */
  readonly validations: FormValidationScope[] = [];
  readonly submissions: Partial<Values>[] = [];
  /** There for a backend that sends the document, which is what `sveltekit` does. */
  readonly readInput?: (form: HTMLFormElement) => Record<string, unknown>;

  readonly #options: MemoryBackendOptions<Values, Result>;
  readonly #names = new Map<string, Named>();
  readonly #gates: (() => void)[] = [];
  #element: HTMLFormElement | null = null;
  // The two kinds apart: only the browser's say whether its rules pass.
  #client = $state.raw(none);
  #server = $state.raw(none);
  #all = { client: none, server: none, list: none };
  #queue: Promise<unknown> = Promise.resolve();
  // A reset lets go of the submission on its way: its answer installs nothing.
  #sent = 0;

  constructor(options: MemoryBackendOptions<Values, Result>) {
    this.#options = options;
    const document = options.like === "sveltekit";
    this.clientValidation = options.clientValidation;
    this.serverValidation = document;
    this.submitsNatively = document;
    if (document) this.readInput = (form) => readDocument(form, this.#names);
  }

  formAttributes(hooks: FormBackendHooks): HTMLFormAttributes {
    return {
      method: "post",
      novalidate: true,
      onsubmit: (event) => {
        event.preventDefault();
        void hooks.onsubmit();
      },
      [createAttachmentKey()]: (element: HTMLFormElement) => {
        this.#element = element;
        return () => {
          this.#element = null;
        };
      },
    };
  }

  fieldName(path: string, kind: FormValueKind): string {
    this.#names.set(path, { path, kind });
    return path;
  }

  setValue(): void {
    // No copy is kept: the values are handed over, or read from the document.
  }

  // What is judged and sent: the values as they are handed over, or what the form's data holds
  // for the fields that were named, read back by kind.
  #data(values: Values): Partial<Values> {
    const element = this.#element;
    if (this.readInput === undefined || element === null) return values;
    const held: Partial<Values> = {};
    for (const [path, value] of Object.entries(readDocument(element, this.#names))) {
      writeAt(held, path, value);
    }
    return held;
  }

  validate(scope: FormValidationScope, values: Values): Promise<void> {
    this.validations.push(scope);
    if (!this.clientValidation && !this.serverValidation) return Promise.resolve();
    const held = this.#hold();
    const run = this.#queue.then(() => this.judge(scope, values, held));
    this.#queue = run.catch(ignore);
    return run;
  }

  #hold(): Promise<void> {
    if (!this.#options.hold) return Promise.resolve();
    return new Promise((resolve) => {
      this.#gates.push(resolve);
    });
  }

  /** Lets the oldest validation that is held finish. */
  release(): void {
    this.#gates.shift()?.();
  }

  /** One validation, out of turn. `validate` takes them one after the other. */
  protected async judge(
    scope: FormValidationScope,
    values: Values,
    held: Promise<void> = Promise.resolve(),
  ): Promise<void> {
    // As the framework has it: a remote form judges what the page holds once it has caught up.
    if (this.readInput !== undefined) await tick();
    const data = this.#data(values);
    await held;
    const ask = this.#options.onvalidate;
    const client = this.clientValidation ? ((await ask?.("client", data)) ?? none) : none;
    if (!this.serverValidation) {
      this.#client = client;
      return;
    }
    if (client.length > 0) {
      // As the framework has it: a server's issue stays unless the browser has one for its field.
      this.#server = this.#server.filter((issue) => !client.some((own) => own.path === issue.path));
    } else if (scope === "full") {
      this.#server = (await ask?.("full", data)) ?? none;
    }
    this.#client = client;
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

  /** The issues the server is taken to have produced. */
  get serverIssues(): readonly FormIssue[] {
    return this.#server;
  }

  set serverIssues(issues: readonly FormIssue[]) {
    this.#server = issues.length === 0 ? none : [...issues];
  }

  dismissServerIssues(path: string): void {
    if (this.serverValidation) return;
    const left = this.#server.filter((issue) => !under(path, issue));
    if (left.length !== this.#server.length) this.#server = left;
  }

  async submit(values: Values): Promise<FormSubmitOutcome<Result>> {
    const sent = this.#sent;
    const data = this.#data(values);
    this.submissions.push(data);
    if (this.#server.length > 0) this.#server = none;
    const answer = await this.#options.onsubmit?.(data);
    const issues = refusalOf(answer);
    if (issues === null) {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- what is no refusal is the result, and so is saying nothing
      return { status: "success", result: answer as Result };
    }
    if (sent === this.#sent) this.#server = issues;
    const cause = new Error("Form: the server refused the submission.", { cause: issues });
    return { status: "rejected", cause };
  }

  reset(): void {
    this.#sent += 1;
    if (this.#server.length > 0) this.#server = none;
    // The framework lets go of everything it holds; the rules of a function run again anyway.
    if (this.serverValidation && this.#client.length > 0) this.#client = none;
  }
}
