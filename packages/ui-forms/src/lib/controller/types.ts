import type { Attachment } from "svelte/attachments";
import type { DateRange } from "@privaty/ui";
import type { FormSettings } from "../backend/types.js";

export interface FormControllerOptions<Values> {
  /** The starting value of every field. Read once: `reset(values)` starts over from others. */
  initialValues?: Partial<Values> | undefined;
  /**
   * The id of the form's element. Build one of your own from the component's `$props.id()`, so
   * that it is the same on a server and in the browser.
   */
  id?: string | undefined;
}

export type DeepPartial<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { [Key in keyof T]?: DeepPartial<T[Key]> }
    : T;

/** What a `Form` gives the controller it renders. Read when it is used, so it may change. */
export interface FormConnection<Result> {
  settings: FormSettings;
  validationDebounce: number;
  resetOnSuccess: boolean;
  focusOnError: boolean;
  onsuccess?: ((result: Result) => unknown) | undefined;
  onfailure?: ((error: unknown) => unknown) | undefined;
}

export interface FormWiringOptions<Value> {
  /** Called after the form has handled the change. */
  onvaluechange?: (value: Value, detail: unknown) => void;
  /** Called after the form has handled the commit: its messages show by then. */
  onvaluecommit?: (value: Value, detail: unknown) => void;
}

interface WiredProps {
  /** The visible messages of the field. Empty while its gate is closed. */
  error: readonly string[];
  /**
   * While the form submits, and before a form made with `createForm` is live: the control
   * takes no edits for the moment, and looks as it did.
   */
  readonly: "busy" | undefined;
  /** The id of the form's element, so a control outside it belongs to the form. */
  form: string;
  /** Tells the form where the control is, and when it is in the document. */
  [key: symbol]: Attachment<HTMLElement>;
}

/** What `form.field`, `form.number` and `form.list` hand a control. Spread all of it. */
export interface FormFieldProps<Value, Reported> extends WiredProps {
  name: string;
  value: Value | undefined;
  defaultValue: Value | undefined;
  onvaluechange: (value: Reported, detail?: unknown) => void;
  onvaluecommit: (value: Reported, detail?: unknown) => void;
}

/** What `form.checked` hands a checkbox or a switch. */
export interface FormCheckedProps extends WiredProps {
  name: string;
  checked: boolean;
  defaultChecked: boolean;
  oncheckedchange: (checked: boolean, detail?: unknown) => void;
  onvaluecommit: (checked: boolean, detail?: unknown) => void;
}

/** What `form.range` hands a control whose value is two dates. */
export interface FormRangeProps extends WiredProps {
  startName: string;
  endName: string;
  value: DateRange;
  defaultValue: DateRange;
  onvaluechange: (value: DateRange, detail?: unknown) => void;
  onvaluecommit: (value: DateRange, detail?: unknown) => void;
}

/** The options of `form.list`. `of` says what the list holds: a list of numbers has to. */
export interface FormListWiringOptions<
  Entry,
  Of extends "string" | "number",
> extends FormWiringOptions<Entry[]> {
  of?: Of;
}
