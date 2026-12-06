import type { StandardSchemaV1 } from "@standard-schema/spec";
import type { RemoteForm, RemoteFormInput } from "$app/server";
import { tick } from "svelte";
import { createAttachmentKey } from "svelte/attachments";
import { createSubscriber } from "svelte/reactivity";
import { convert, deepSet, fieldProxy, nameOfPath, type Issue } from "./remote-fields.fixture.js";

// A remote form without SvelteKit, written after the client's own of 3.4.0
// (`runtime/client/remote-functions/form.svelte.js`), step for step where a backend can tell:
// what a submit, a validation, a preflight and a reset do to the issues, and in which order.

export interface Answer {
  issues?: { path: (string | number)[]; message: string }[];
  result?: unknown;
}

export type Server = (
  data: Record<string, unknown>,
  validateOnly: boolean,
) => Answer | Promise<Answer>;

function nothing(): void {
  // No callback was given yet.
}

type Found = { message: string; path?: readonly unknown[] | undefined };

function normalize(issue: Found, server: boolean): Issue {
  const path = (issue.path ?? []).map((segment) =>
    typeof segment === "object" && segment !== null ? (segment as { key: string }).key : segment,
  ) as (string | number)[];
  return { name: nameOfPath(path), path, message: issue.message, server };
}

/** One instance of a remote form: the unkeyed one, or the one of a key. */
export class FakeRemote {
  readonly formId: string;
  readonly actionId: string;
  /** What reached the server, and whether only to be validated. */
  readonly requests: { data: Record<string, unknown>; validateOnly: boolean }[] = [];
  /** What a callback of `enhance` threw, which the framework would show as an error page. */
  readonly thrown: unknown[] = [];
  readonly instance: Record<string | symbol, unknown> = { method: "POST" };
  element: HTMLFormElement | null = null;
  pending = 0;
  #issues: Issue[] = [];
  #input: Record<string, unknown> = {};
  #result: unknown;
  #schema: StandardSchemaV1 | undefined;
  #callback: (form: object) => unknown = nothing;
  #submitted = false;
  #validated = 0;
  #changed = (): void => undefined;
  readonly #read = createSubscriber((update) => {
    this.#changed = update;
  });
  readonly #server: Server;

  constructor(formId: string, server: Server, key?: string) {
    this.formId = formId;
    this.#server = server;
    this.actionId = formId + (key === undefined ? "" : `/${JSON.stringify(key)}`);
    this.#define();
    if (key !== undefined) return;
    Object.defineProperty(this.instance, "for", {
      value: (of: string) => new FakeRemote(formId, server, of).instance,
    });
  }

  get issues(): Issue[] {
    this.#read();
    return this.#issues;
  }

  set issues(issues: Issue[]) {
    this.#issues = issues;
    this.#changed();
  }

  #define(): void {
    Object.defineProperty(this.instance, "action", {
      enumerable: true,
      get: () => `?/remote=${encodeURIComponent(this.actionId)}`,
    });
    this.instance[createAttachmentKey()] = (form: HTMLFormElement) => this.#attach(form);
    Object.defineProperties(this.instance, {
      element: { get: () => this.element },
      result: { get: () => (this.#read(), this.#result) },
      pending: { get: () => this.pending },
      fields: { get: () => this.#fields() },
      preflight: { value: (schema: StandardSchemaV1) => ((this.#schema = schema), this.instance) },
      enhance: {
        value: (callback: (form: object) => unknown) => (
          (this.#callback = callback),
          this.instance
        ),
      },
      validate: {
        value: (options?: { all?: boolean; preflightOnly?: boolean }) => this.#validate(options),
      },
    });
  }

  #fields(): unknown {
    return fieldProxy({
      formId: this.formId,
      get: () => this.#input,
      set: (path, value) => {
        deepSet(this.#input, path.map(String), value);
      },
      issues: () => this.issues,
    });
  }

  #attach(form: HTMLFormElement): () => void {
    if (this.element) throw new Error("remote_form_multiple_elements");
    this.element = form;
    const submit = (event: SubmitEvent): void => void this.#onSubmit(form, event);
    const reset = (): void => void this.#reset(form);
    form.addEventListener("submit", submit);
    form.addEventListener("reset", reset);
    return () => {
      form.removeEventListener("submit", submit);
      form.removeEventListener("reset", reset);
      this.element = null;
    };
  }

  // The issues of the browser's rules, laid over the server's: a server's stays unless the
  // browser has one for the same field.
  #merge(client: Issue[]): Issue[] {
    const names = new Set(client.map((issue) => issue.name));
    return [...this.#issues.filter((issue) => issue.server && !names.has(issue.name)), ...client];
  }

  async #preflight(data: FormData): Promise<boolean> {
    const validated = await this.#schema?.["~standard"].validate(convert(this.formId, data));
    if (validated?.issues) {
      this.issues = this.#merge(validated.issues.map((issue) => normalize(issue, false)));
      return false;
    }
    if (this.#schema) this.issues = this.#issues.filter((issue) => issue.server);
    return true;
  }

  async #onSubmit(form: HTMLFormElement, event: SubmitEvent): Promise<void> {
    const action = new URL(form.action).searchParams.get("/remote");
    // The framework leaves such a submit to the browser, which would leave the page.
    event.preventDefault();
    if (form.method !== "post" || action !== this.actionId) {
      this.thrown.push(new Error(`not this form's submit: ${form.method} ${form.action}`));
      return;
    }
    const data = new FormData(form, event.submitter);
    this.#submitted = true;
    this.pending += 1;
    try {
      if (!(await this.#preflight(data))) return;
      await this.#callback({ submit: () => this.#send(data) });
    } catch (error) {
      this.thrown.push(error);
    } finally {
      this.pending -= 1;
    }
  }

  async #send(data: FormData): Promise<boolean> {
    await Promise.resolve();
    const sent = convert(this.formId, data);
    this.requests.push({ data: sent, validateOnly: false });
    try {
      const answer = await this.#server(sent, false);
      this.#result = answer.result;
      this.issues = (answer.issues ?? []).map((issue) => normalize(issue, true));
      return this.#issues.length === 0;
    } catch (error) {
      this.#result = undefined;
      this.issues = [];
      throw error;
    }
  }

  async #validate({ all = false, preflightOnly = false } = {}): Promise<void> {
    this.#validated += 1;
    const id = this.#validated;
    await tick();
    if (!this.element) return;
    const data = new FormData(this.element);
    const converted = convert(this.formId, data);
    const validated = await this.#schema?.["~standard"].validate(converted);
    if (this.#validated !== id) return;
    let found: Issue[] = [];
    if (validated?.issues) {
      found = validated.issues.map((issue) => normalize(issue, false));
    } else if (!preflightOnly) {
      this.requests.push({ data: converted, validateOnly: true });
      const answer = await this.#server(converted, true);
      if (this.#validated !== id) return;
      found = (answer.issues ?? []).map((issue) => normalize(issue, true));
    }
    // No field of this fake was ever left, so nothing may show but for `all` or a submit.
    if (!all && !this.#submitted) found = [];
    this.issues = !validated?.issues && !preflightOnly ? found : this.#merge(found);
  }

  async #reset(form: HTMLFormElement): Promise<void> {
    await tick();
    this.#input = convert(this.formId, new FormData(form));
    this.issues = [];
    this.#submitted = false;
  }
}

/** A fake remote form, typed as SvelteKit types its own. */
export function fakeRemote<Input extends RemoteFormInput, Output>(
  server: Server,
  formId = "h4sh/savePerson",
  key?: string,
) {
  const remote = new FakeRemote(formId, server, key);
  return { remote, form: remote.instance as unknown as RemoteForm<Input, Output> };
}
