import type { Component } from "svelte";
import { rules } from "../backend/schema.fixture.js";
import { mapProblemDetails } from "../backend/problem-details.js";
import type { FormIssue } from "../backend/types.js";
import type { FormController } from "../controller/controller.js";
import type { FormConnection } from "../controller/types.js";
import { sameValue } from "../controller/values.js";
import { createForm } from "../create-form.js";
import { fakeRemote, type FakeRemote } from "../sveltekit/remote.fixture.js";
import { remoteForm } from "../sveltekit.js";

// What the page of `wired.fixture.svelte` is given: a form of either backend, and one control
// with the wiring that is for it. Nothing here needs a browser, so a server test reads it too.

// A type, as a schema infers one: an interface is no input of a remote form to SvelteKit.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type Sheet = {
  text: string;
  count: number;
  agreed: boolean;
  picked: string[];
  ids: number[];
  from: string;
  to: string;
  lines: { sku: string }[];
};

export const blank: Sheet = {
  text: "",
  count: 0,
  agreed: false,
  picked: [],
  ids: [],
  from: "",
  to: "",
  lines: [],
};

export type Path = keyof Sheet;
export type Heard = (value: unknown, detail: unknown) => void;

/** The callbacks a page asks the wiring to pass on. */
export interface Hearing {
  onvaluechange?: Heard;
  onvaluecommit?: Heard;
}

/** One control, and what a test does with it. */
export interface Wired {
  id: string;
  component: Component<Record<string, unknown>>;
  /** What the control is given beside its label and the wiring. */
  given?: Record<string, unknown>;
  wire: (form: FormController<Sheet>, heard: Hearing) => object;
  /** What the field starts with, what the user makes of it, and what a script sets: by path. */
  start: Partial<Sheet>;
  next: Partial<Sheet>;
  third: Partial<Sheet>;
  /** The user's edit, up to the commit. */
  edit: (root: HTMLElement) => Promise<void>;
  /** What the rules refuse, where it is not simply `next`. */
  refuses?: (values: Partial<Sheet>) => boolean;
}

export interface WiredPage {
  form: FormController<Sheet>;
  wired: Wired;
  heard?: Hearing;
  connection?: Partial<FormConnection<unknown>>;
  /** The control stands after the form's element, not in it. */
  outside?: boolean;
  shown?: boolean;
  /** A read-only `Fieldset` stands around the control. */
  locked?: boolean;
}

/** What a page of these tests gives the controller it renders, with what the test changes. */
export function connecting(
  over: () => Partial<FormConnection<unknown>>,
): () => FormConnection<unknown> {
  return () => ({
    settings: { resolveMessage: (issue) => issue.message, mapError: mapProblemDetails },
    validationDebounce: 20,
    resetOnSuccess: true,
    focusOnError: true,
    ...over(),
  });
}

export interface EveryPage {
  form: FormController<Sheet>;
}

export interface ByHandPage {
  form: FormController<Sheet>;
  /** The input is given the attachment of the wiring as well. */
  attached?: boolean;
}

export type Backend = "createForm" | "remoteForm";
export const backends: Backend[] = ["createForm", "remoteForm"];

export function pathsOf(wired: Wired): Path[] {
  return Object.keys(wired.start) as Path[];
}

/** The rules of a page: what the user makes of the field is refused. */
export function refusal(wired: Wired, values: Partial<Sheet>): FormIssue[] {
  const changed = pathsOf(wired).filter((path) => !sameValue(wired.start[path], wired.next[path]));
  const refused =
    wired.refuses?.(values) ?? changed.every((path) => sameValue(values[path], wired.next[path]));
  const last = changed.at(-1);
  return refused && last !== undefined ? [{ path: last, message: `${last} is refused` }] : [];
}

export interface Made {
  form: FormController<Sheet>;
  /** What was sent, in the order it was. A submission waits until it is released. */
  sent: Partial<Sheet>[];
  release: () => void;
  remote?: FakeRemote;
}

function nothing(): void {
  // Nothing is held yet.
}

export type Finding = (values: Partial<Sheet>) => FormIssue[];

/**
 * A form of either backend that starts with the control's values and holds its submissions.
 * Its rules refuse what the user makes of the field, unless `find` says what they find.
 */
export function made(backend: Backend, wired: Wired, find?: Finding): Made {
  const schema = rules<Sheet>((values) => (find ?? refusal.bind(null, wired))(values));
  const sent: Partial<Sheet>[] = [];
  let free = nothing;
  const held = (): Promise<void> =>
    new Promise((resolve) => {
      free = resolve;
    });
  const release = (): void => {
    free();
  };
  if (backend === "createForm") {
    const form = createForm<Sheet, string>({
      initialValues: { ...blank, ...wired.start },
      schema,
      submit: async (values) => {
        sent.push(values);
        await held();
        return "saved";
      },
    });
    return { form, sent, release };
  }
  const { remote, form: instance } = fakeRemote<Sheet, string>(async (data, validateOnly) => {
    if (!validateOnly) {
      sent.push(data);
      await held();
    }
    return { result: "saved" };
  });
  const form = remoteForm(instance, { schema, initialValues: wired.start });
  return { form, sent, release, remote };
}

function text(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}

function texts(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((entry: unknown) => text(entry));
  if (typeof value === "boolean") return value ? ["on"] : [];
  return value === null || value === undefined || value === "" ? [""] : [text(value)];
}

/** What the document would send for these values, by path. */
export function asSent(values: Partial<Sheet>): Record<string, string[]> {
  return Object.fromEntries(Object.entries(values).map(([path, value]) => [path, texts(value)]));
}
