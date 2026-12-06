import { DEV } from "esm-env";
import { untrack } from "svelte";
import type { FormBackend, FormIssue, FormValueKind } from "../backend/types.js";
import { nextFormId } from "./ids.js";
import { assign, type AssignedIssues } from "./issues.js";
import type { FormConnection, FormControllerOptions } from "./types.js";
import { Validator } from "./validator.js";
import { copyOf, kindOf, mergeOver, readAt, sameValue, writeAt } from "./values.js";
import { WiredField } from "./wired-field.svelte.js";

type Store = Record<string, unknown>;

interface Assigned {
  issues: readonly FormIssue[];
  mounted: string;
  result: AssignedIssues;
}

/** What was handed out for a path, and the options of the latest call for it. */
export interface WiredProps {
  props: object;
  latest: { options: unknown };
}

/** Who keeps the list of messages last handed out. */
export interface Shown {
  shown: readonly string[];
}

function isStore(value: unknown): value is Store {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// A snapshot is no copy on a server. The store, what a reset returns to and what the page
// passed in are three things: an edit of the first is not to reach the others.
function toStore(values: unknown): Store {
  const copy = copyOf($state.snapshot(values));
  return isStore(copy) ? copy : {};
}

function sameTexts(first: readonly string[], second: readonly string[]): boolean {
  return first.length === second.length && first.every((text, at) => text === second[at]);
}

/** The state of one form and the rules it goes by. `FormController` is the face of it. */
export class FormCore<Values, Result> {
  readonly backend: FormBackend<Values, Result>;
  readonly id: string;
  readonly validator: Validator<Values, Result>;
  /** What every field holds, and what it holds after a reset. */
  store: Store = $state({});
  baseline: Store = $state({});
  readonly fields = new Map<string, WiredField>();
  /** The props handed out for a path, so the same are handed out again. */
  readonly props = new Map<string, WiredProps>();
  // How many fields there are, for what is read off all of them.
  #wired = $state(0);
  live = $state(false);
  submitting = $state(false);
  submitAttempted = $state(false);
  submitError = $state.raw<unknown>();
  /** The backend held issues when the form went live. They show without an attempt. */
  held = $state(false);
  connection: (() => FormConnection<Result>) | null = $state.raw(null);
  element: HTMLFormElement | null = null;
  /** Issues that only the server can take back are in the set. */
  serverIssues = false;
  /** Goes up when the form is reset or leaves the page: what was started before is let go. */
  epoch = 0;
  /** Counts what was written, so a validation knows whether it judged what is there now. */
  writes = 0;
  /** A submit attempt is being checked, and what came of the last one that was. */
  checking = false;
  attempt: Promise<boolean> | null = null;
  sending = false;
  /** The reset the browser is told to make is the controller's own. */
  resetting = false;
  /** The gates of the submit buttons. An attempt is ignored while all of them are closed. */
  readonly gates = new Set<() => boolean>();
  #assigned: Assigned | null = null;
  readonly #formShown: Shown = { shown: [] };

  constructor(backend: FormBackend<Values, Result>, options: FormControllerOptions<Values>) {
    this.backend = backend;
    this.id = options.id ?? nextFormId();
    this.validator = new Validator(this);
    this.store = toStore(options.initialValues);
    this.baseline = toStore(options.initialValues);
  }

  get values(): Values {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the store is the values, by the paths' own types
    return this.store as Values;
  }

  /** A plain copy of the values, for a backend to judge or to send. */
  snapshot(): Values {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- as above
    return copyOf($state.snapshot(this.store)) as Values;
  }

  get ready(): boolean {
    return this.live || this.backend.submitsNatively;
  }

  /** Wired controls are read-only: nothing they took would reach the form, or it is on its way. */
  get locked(): boolean {
    return this.submitting || !this.ready;
  }

  get debounce(): number {
    return this.connection?.().validationDebounce ?? 400;
  }

  get valid(): boolean {
    if (this.backend.clientValidation) return this.backend.clientValid;
    return this.backend.serverValidation ? this.backend.issues().length === 0 : true;
  }

  get dirty(): boolean {
    void this.#wired;
    for (const field of this.fields.values()) {
      const [now, start] = [readAt(this.store, field.path), readAt(this.baseline, field.path)];
      if (field.mounted && !sameValue(now, start)) return true;
    }
    return false;
  }

  /** Every gate is open. Before the form is live, issues the backend holds are from an attempt. */
  get open(): boolean {
    if (this.submitAttempted) return true;
    return this.live ? this.held : this.backend.issues().length > 0;
  }

  gateOpen(): boolean {
    return this.gates.size === 0 || [...this.gates].some((isOpen) => isOpen());
  }

  /** The field at a path, made when it is first asked for. */
  field(path: string, kind: FormValueKind): WiredField {
    const known = this.fields.get(path);
    if (known) {
      if (DEV && known.kind !== kind) {
        console.warn(`Form: "${path}" is wired as ${known.kind} and as ${kind}. The first holds.`);
      }
      return known;
    }
    const field = new WiredField(path, kind);
    this.fields.set(path, field);
    // Asked for while the page renders, where state may not be written. The count is no part of
    // what is being rendered: whatever read it is told, and reads it again.
    untrack(() => {
      this.#wired += 1;
    });
    return field;
  }

  nameOf(field: WiredField): string {
    field.name ??= this.backend.fieldName(field.path, field.kind);
    return field.name;
  }

  assigned(): AssignedIssues {
    void this.#wired;
    const issues = this.backend.issues();
    const paths = [...this.fields.values()]
      .filter((field) => field.mounted)
      .map(({ path }) => path);
    const mounted = paths.join("\n");
    if (this.#assigned?.issues !== issues || this.#assigned.mounted !== mounted) {
      this.#assigned = { issues, mounted, result: assign(issues, new Set(paths)) };
    }
    return this.#assigned.result;
  }

  #resolve(issue: FormIssue): string {
    const settings = this.connection?.().settings;
    return settings ? settings.resolveMessage(issue) : issue.message;
  }

  // The same list is handed out while it holds the same texts: a control announces a change.
  #keep(texts: readonly string[], memo: Shown): readonly string[] {
    if (!sameTexts(texts, memo.shown)) memo.shown = texts;
    return memo.shown;
  }

  /** The messages that show at these fields, the first field's first. */
  messages(fields: readonly WiredField[], memo: Shown): readonly string[] {
    const { open } = this;
    const texts: string[] = [];
    for (const field of fields) {
      const own = field.touched || open ? this.assigned().fields.get(field.path) : undefined;
      for (const issue of field.mounted ? (own ?? []) : []) texts.push(this.#resolve(issue));
    }
    return this.#keep(texts, memo);
  }

  /** The messages of the issues that no field shows. */
  formMessages(): readonly string[] {
    const issues = this.open ? this.assigned().form : [];
    const texts = issues.map((issue) => this.#resolve(issue));
    return this.#keep(texts, this.#formShown);
  }

  touched(path: string): boolean {
    void this.#wired;
    return this.fields.get(path)?.touched ?? false;
  }

  /** Stores a value without asking for a validation. */
  write(path: string, value: unknown): void {
    writeAt(this.store, path, value);
    this.writes += 1;
    this.backend.setValue(path, this.fields.get(path)?.kind ?? kindOf(value), value);
    if (!this.backend.serverValidation) this.backend.dismissServerIssues(path);
  }

  /** An edit: what a control reported, or what `setValue` was given. No gate opens. */
  edit(entries: readonly (readonly [path: string, value: unknown])[]): void {
    for (const [path, value] of entries) this.write(path, value);
    this.validator.edited();
  }

  /** A commit: the gates of these fields open once what they hold has been validated. */
  async committed(fields: readonly WiredField[]): Promise<void> {
    const { epoch } = this;
    if (!(await this.validator.settled()) || epoch !== this.epoch) return;
    for (const field of fields) {
      if (field.mounted) field.touched = true;
    }
  }

  reset(values?: unknown): void {
    if (values !== undefined) {
      this.baseline = toStore(mergeOver($state.snapshot(this.baseline), $state.snapshot(values)));
    }
    this.restore();
    const { element } = this;
    if (element === null) return;
    // The browser sets the native inputs back, and core's controls follow their defaults. The
    // call goes to the prototype: a control named `reset` stands in the form's own place.
    this.resetting = true;
    try {
      HTMLFormElement.prototype.reset.call(element);
    } finally {
      this.resetting = false;
    }
  }

  /** The reset of the model: every value back, every gate closed, nothing of the server's left. */
  restore(): void {
    this.epoch += 1;
    this.writes += 1;
    this.store = toStore(this.baseline);
    for (const field of this.fields.values()) {
      field.touched = false;
      this.backend.setValue(field.path, field.kind, readAt(this.store, field.path));
    }
    this.submitAttempted = false;
    this.submitError = undefined;
    this.submitting = false;
    this.held = false;
    this.serverIssues = false;
    this.backend.reset();
    this.validator.edited();
  }
}
