import { DEV } from "esm-env";
import type { DateRange } from "@privaty/ui";
import type { FormBackend } from "../backend/types.js";
import { FormCore } from "./core.svelte.js";
import { coreOf, keepCore } from "./internals.js";
import type { FormFieldValue, FormPath, FormPathOf, FormValueAt } from "./path-types.js";
import type {
  DeepPartial,
  FormCheckedProps,
  FormControllerOptions,
  FormFieldProps,
  FormListWiringOptions,
  FormRangeProps,
  FormWiringOptions,
} from "./types.js";
import { leavesOf, readAt } from "./values.js";
import { checkedProps, rangeProps, valueProps, type Latest } from "./wiring.js";

type Texts<Values> = FormPathOf<Values, string>;
type ListProps<Values, Path extends string, Entry> = FormFieldProps<
  FormFieldValue<Values, Path, Entry[]>,
  Entry[]
>;

/**
 * One form: its values, what is dirty, touched and valid, and the props that connect a control
 * to it. `createForm` and `remoteForm` make one; `Form` renders it.
 *
 * Create it in a component's script or in an event handler, never in a module: it holds the
 * state of one form, and a module's state is every request's on a server.
 */
export class FormController<Values = unknown, Result = unknown> {
  /** Says in the type what the form's submit resolves to. It is never there. */
  declare readonly "~result"?: Result;

  constructor(backend: FormBackend<Values, Result>, options: FormControllerOptions<Values> = {}) {
    keepCore(this, new FormCore(backend, options));
  }

  /** The id of the form's element. Controls outside the element belong to the form by it. */
  get id(): string {
    return coreOf(this).id;
  }

  /** The current value of every field, by path, in its own type. */
  get values(): Readonly<Values> {
    return coreOf(this).values;
  }

  /** A mounted field holds something else than it started with. */
  get dirty(): boolean {
    return coreOf(this).dirty;
  }

  /** The rules the form can check again without submitting found nothing, shown or not. */
  get valid(): boolean {
    return coreOf(this).valid;
  }

  /** A submit would be handled now. */
  get ready(): boolean {
    return coreOf(this).ready;
  }

  get submitting(): boolean {
    return coreOf(this).submitting;
  }

  /** A submit was attempted since the last reset, a blocked one included. */
  get submitAttempted(): boolean {
    return coreOf(this).submitAttempted;
  }

  /** What the last failed submission threw. */
  get submitError(): unknown {
    return coreOf(this).submitError;
  }

  /** The messages that no field shows, once they are visible. */
  get formErrors(): readonly string[] {
    return coreOf(this).formMessages();
  }

  /** The messages visible for one field. Empty while its gate is closed. */
  errors(name: FormPath<Values>): readonly string[] {
    const field = coreOf(this).fields.get(name);
    return field ? coreOf(this).messages([field], field) : [];
  }

  /** Whether a commit has opened the field's gate. */
  touched(name: FormPath<Values>): boolean {
    return coreOf(this).touched(name);
  }

  value<Path extends FormPath<Values>>(name: Path): FormValueAt<Values, Path> {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the path's type says what is there
    return readAt(coreOf(this).store, name) as FormValueAt<Values, Path>;
  }

  /** Sets one value as an edit would: it is validated, and no gate opens. */
  setValue<Path extends FormPath<Values>>(name: Path, value: FormValueAt<Values, Path>): void {
    coreOf(this).edit([[name, value]]);
  }

  /** Sets several values, with one validation. An object goes key by key. */
  setValues(values: DeepPartial<Values>): void {
    coreOf(this).edit(leavesOf(values));
  }

  /** Validates now and resolves to `valid`. Opens no gate. */
  async validate(): Promise<boolean> {
    await coreOf(this).validator.whole();
    return this.valid;
  }

  /** Requests a submit of the mounted form, as a press on its submit button would. */
  submit(): void {
    const { element } = coreOf(this);
    if (element !== null) element.requestSubmit();
    else if (DEV) console.warn("Form: submit() does nothing while no Form renders the controller.");
  }

  /**
   * Returns every field to its initial value. Given `values`, they are laid over the initial
   * values first: a path that is given starts from a new value from now on.
   */
  reset(values?: DeepPartial<Values>): void {
    coreOf(this).reset(values);
  }

  #wire<Props extends object, Reported>(
    key: string,
    options: FormWiringOptions<Reported> | undefined,
    make: (latest: Latest<Reported>) => Props,
  ): Props {
    const { props } = coreOf(this);
    let wired = props.get(key);
    if (wired === undefined) {
      const latest: Latest<Reported> = { options };
      wired = { latest, props: make(latest) };
      props.set(key, wired);
    }
    wired.latest.options = options;
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- what was made for a path is what is asked for again
    return wired.props as Props;
  }

  /** For a control that holds a string: text, a choice among strings, a date or a time. */
  field<Path extends Texts<Values>>(
    name: Path,
    options?: FormWiringOptions<string | null>,
  ): FormFieldProps<FormFieldValue<Values, Path, string>, string | null> {
    const core = coreOf(this);
    return this.#wire(`string ${name}`, options, (latest) =>
      valueProps(core, core.field(name, "string"), latest),
    );
  }

  /** For a control that holds a number. */
  number<Path extends FormPathOf<Values, number>>(
    name: Path,
    options?: FormWiringOptions<number | null>,
  ): FormFieldProps<FormFieldValue<Values, Path, number>, number | null> {
    const core = coreOf(this);
    return this.#wire(`number ${name}`, options, (latest) =>
      valueProps(core, core.field(name, "number"), latest),
    );
  }

  /** For a checkbox or a switch. */
  checked(
    name: FormPathOf<Values, boolean>,
    options?: FormWiringOptions<boolean>,
  ): FormCheckedProps {
    const core = coreOf(this);
    return this.#wire(`boolean ${name}`, options, (latest) =>
      checkedProps(core, core.field(name, "boolean"), latest),
    );
  }

  /** For a control that holds a list. A list of numbers says so: `{ of: "number" }`. */
  list<Path extends FormPathOf<Values, readonly string[]>>(
    name: Path,
    options?: FormListWiringOptions<string, "string">,
  ): ListProps<Values, Path, string>;
  list<Path extends FormPathOf<Values, readonly number[]>>(
    name: Path,
    options: FormListWiringOptions<number, "number"> & { of: "number" },
  ): ListProps<Values, Path, number>;
  list(
    name: string,
    options?: FormListWiringOptions<string, "string"> | FormListWiringOptions<number, "number">,
  ): object {
    const core = coreOf(this);
    const kind = options?.of === "number" ? "number-list" : "string-list";
    return this.#wire<object, never>(`${kind} ${name}`, options, (latest) =>
      valueProps(core, core.field(name, kind), latest),
    );
  }

  /** For a control whose value is two dates, held as two fields. */
  range(
    startName: Texts<Values>,
    endName: Texts<Values>,
    options?: FormWiringOptions<DateRange>,
  ): FormRangeProps {
    const core = coreOf(this);
    return this.#wire(`range ${startName} ${endName}`, options, (latest) =>
      rangeProps(core, [core.field(startName, "string"), core.field(endName, "string")], latest),
    );
  }
}
