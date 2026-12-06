import type { StandardSchemaV1 } from "@standard-schema/spec";
import { BROWSER } from "esm-env";
import { tick } from "svelte";
import { createAttachmentKey } from "svelte/attachments";
import type { HTMLFormAttributes } from "svelte/elements";
import { on } from "svelte/events";
import { carry } from "../backend/attributes.js";
import type {
  FormBackend,
  FormBackendHooks,
  FormIssue,
  FormSubmitOutcome,
  FormValidationScope,
  FormValueKind,
} from "../backend/types.js";
import { issuesOf, nameOf, setField } from "./fields.js";
import { readDocument, type Named } from "../backend/read-document.js";
import type { RemoteLike, RemoteSubmission } from "./types.js";

const none: readonly FormIssue[] = [];

// The remote forms a form in this page has rendered before. What such a one still holds is of
// an earlier use: the framework keeps a form's issues for as long as the page lives.
const used = new WeakSet<object>();

function ignore(): void {
  // Who asked for the validation hears of its failure. The next one starts all the same.
}

function same(first: readonly FormIssue[], second: readonly FormIssue[]): boolean {
  return (
    first.length === second.length &&
    first.every((issue, at) => {
      const other = second.at(at);
      return issue.path === other?.path && issue.message === other.message;
    })
  );
}

// The framework lets go of its issues when its form is reset, and in no other way. It is told
// of a reset that is cancelled: nothing in the document changes for it, and whoever else
// listens (a control, the controller) leaves a reset alone that did not take place.
function forget(element: HTMLFormElement): void {
  const stop = on(element, "reset", (event) => {
    event.preventDefault();
  });
  element.dispatchEvent(new Event("reset", { cancelable: true }));
  stop();
}

/** The backend of `remoteForm`: the framework validates, submits and keeps the issues. */
export class RemoteBackend<Input, Output> implements FormBackend<Input, Output | undefined> {
  readonly clientValidation: boolean;
  readonly serverValidation = true;
  readonly keepsServerIssues = true;
  readonly submitsNatively = true;

  readonly #form: RemoteLike<Output>;
  readonly #names = new Map<string, Named>();
  #sending: RemoteSubmission | undefined;
  #passes = $state(true);
  // What the framework holds is of an earlier use, and is not shown until it has let go of it.
  #hidden = $state(false);
  // A submission is on its way. What the framework still holds is what the server said of the
  // one before: it lets go of that when the answer is in, and the form as it sends.
  #flying = $state(false);
  #stale = false;
  #turn = 0;
  #sent = 0;
  #shown = none;
  #queue: Promise<unknown> = Promise.resolve();

  constructor(form: RemoteLike<Output>, schema?: StandardSchemaV1<Input, unknown>) {
    this.#form = form;
    this.clientValidation = schema !== undefined;
    if (schema !== undefined) form.preflight(this.#watched(schema));
    if (BROWSER && used.has(form)) this.#letGo();
  }

  // The framework says of no issue whether the browser's rules found it. So the schema it is
  // given tells of every verdict it reaches, on the very input the framework judged.
  #watched(schema: StandardSchemaV1<Input, unknown>): StandardSchemaV1<unknown, unknown> {
    const standard = schema["~standard"];
    return {
      "~standard": {
        version: standard.version,
        vendor: standard.vendor,
        validate: async (value) => {
          const result = await standard.validate(value);
          // As the framework reads it: any list of issues is a failure, an empty one too.
          this.#passes = !result.issues;
          return result;
        },
      },
    };
  }

  #letGo(): void {
    this.#hidden = true;
    const { element } = this.#form;
    if (element === null) {
      this.#stale = true;
      return;
    }
    forget(element);
    // The framework clears a tick after it was told. Then what it holds is new.
    this.#turn += 1;
    const turn = this.#turn;
    void tick()
      .then(() => tick())
      .then(() => {
        if (turn === this.#turn && !this.#stale) this.#hidden = false;
      });
  }

  formAttributes(hooks: FormBackendHooks): HTMLFormAttributes {
    const enhanced = this.#form.enhance(async (sending) => {
      this.#sending = sending;
      try {
        await hooks.onsubmit();
      } catch (error) {
        // A throw here would be the framework's to show, as an error page.
        reportError(error);
      } finally {
        this.#sending = undefined;
      }
    });
    const attributes = carry<HTMLFormAttributes>({}, enhanced);
    // After the framework's own attachment: it listens by the time this one runs.
    attributes[createAttachmentKey()] = () => {
      used.add(this.#form);
      if (!this.#stale) return;
      this.#stale = false;
      this.#letGo();
    };
    return attributes;
  }

  fieldName(path: string, kind: FormValueKind): string {
    const name = nameOf(this.#form.fields, path, kind);
    this.#names.set(name, { path, kind });
    return name;
  }

  setValue(path: string, _kind: FormValueKind, value: unknown): void {
    if (BROWSER) setField(this.#form.fields, path, value);
  }

  validate(scope: FormValidationScope): Promise<void> {
    if (!BROWSER) return Promise.resolve();
    // One at a time: the framework drops a validation that another one overtakes, and whoever
    // waited for the first would take its issues for settled.
    const run = this.#queue.then(() =>
      this.#form.validate({ all: true, preflightOnly: scope === "client" }),
    );
    this.#queue = run.catch(ignore);
    return run;
  }

  issues(): readonly FormIssue[] {
    const found = this.#hidden || this.#flying ? none : issuesOf(this.#form.fields);
    if (!same(found, this.#shown)) this.#shown = found;
    return this.#shown;
  }

  get clientValid(): boolean {
    return this.#passes;
  }

  dismissServerIssues(): void {
    // The server is asked again instead.
  }

  async submit(): Promise<FormSubmitOutcome<Output | undefined>> {
    const sending = this.#sending;
    if (sending === undefined)
      throw new Error("Form: a remote form submits from its submit event.");
    const sent = this.#sent;
    this.#flying = true;
    let passed = false;
    try {
      passed = await sending.submit();
    } finally {
      this.#flying = false;
    }
    // An answer that comes after a reset is the framework's all the same: it is let go of.
    if (sent !== this.#sent) this.#letGo();
    if (passed) return { status: "success", result: this.#form.result };
    // To whoever hears of it once its form is gone, it is an error as any other.
    const cause = new Error("Form: the server refused the submission.", {
      cause: issuesOf(this.#form.fields),
    });
    return { status: "rejected", cause };
  }

  reset(): void {
    this.#sent += 1;
    this.#passes = true;
    if (BROWSER) this.#letGo();
  }

  readInput(form: HTMLFormElement): Record<string, unknown> {
    return readDocument(form, this.#names);
  }
}
