import type { ClassValue, HTMLTextareaAttributes } from "svelte/elements";
import type { FieldContractProps, FieldPartClasses } from "../field/types.js";

export interface TextareaChangeDetail {
  reason: "input";
}

export interface TextareaCommitDetail {
  reason: "blur";
}

export interface TextareaClasses extends FieldPartClasses {
  control?: ClassValue | null;
  input?: ClassValue | null;
  counter?: ClassValue | null;
}

// Redefined here, part of the field contract, or a constraint the browser validates.
type Omitted =
  | "class"
  | "children"
  | "value"
  | "defaultValue"
  | "defaultvalue"
  | "rows"
  | "cols"
  | "maxlength"
  | "minlength"
  | "required"
  | "disabled"
  | "readonly"
  | "id";

/**
 * Free text over several lines, in a box that grows with it. Every attribute it does not know
 * goes to the `<textarea>`.
 */
export interface TextareaProps extends Omit<HTMLTextareaAttributes, Omitted>, FieldContractProps {
  /** Bindable. `undefined` is read as empty; the component writes `""`. */
  value?: string;
  /** What a form reset returns to. Default: the text it mounted with. */
  defaultValue?: string;
  /** Lines shown when empty. The box never gets shorter. Default `3`. */
  rows?: number;
  /** Lines after which the box stops growing and scrolls. Default `10`. */
  maxRows?: number;
  /** Typing and pasting stop at this many characters. */
  maxlength?: number;
  /** Shows the character count under the box; with `maxlength`, as "count / limit". */
  counter?: boolean;
  /** Fires on every edit the user makes. */
  onvaluechange?: (value: string, detail: TextareaChangeDetail) => void;
  /** Fires when focus leaves, when the text differs from the last text it reported. */
  onvaluecommit?: (value: string, detail: TextareaCommitDetail) => void;
  class?: ClassValue | null;
  classes?: TextareaClasses;
  ref?: HTMLTextAreaElement | null;
}
