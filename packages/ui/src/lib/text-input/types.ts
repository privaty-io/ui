import type { Snippet } from "svelte";
import type { ClassValue, HTMLInputAttributes } from "svelte/elements";
import type {
  FieldContractProps,
  FieldPartClasses,
  OmittedInputAttributes,
} from "../field/types.js";
import type { IconSource } from "../types.js";

/** Which kind of text it holds. It chooses the on-screen keyboard; it never validates. */
export type TextInputType = "text" | "email" | "url" | "tel";

export interface TextInputChangeDetail {
  reason: "input" | "clear";
}

export interface TextInputCommitDetail {
  reason: "blur" | "enter";
}

export interface TextInputClasses extends FieldPartClasses {
  control?: ClassValue | null;
  leading?: ClassValue | null;
  input?: ClassValue | null;
  trailing?: ClassValue | null;
  clear?: ClassValue | null;
  counter?: ClassValue | null;
}

/** One line of free text. Every attribute it does not know goes to the `<input>`. */
export interface TextInputProps
  extends Omit<HTMLInputAttributes, OmittedInputAttributes>, FieldContractProps {
  /** Bindable. `undefined` is read as empty; the component writes `""`. */
  value?: string;
  /** What a form reset returns to. Default: the text it mounted with. */
  defaultValue?: string;
  /** Default `text`. */
  type?: TextInputType;
  /** Shows a clear button while there is text. Default `false`. */
  clearable?: boolean;
  /** Typing and pasting stop at this many characters. */
  maxlength?: number;
  /** Shows the character count under the box; with `maxlength`, as "count / limit". */
  counter?: boolean;
  /** At the start of the box. */
  icon?: IconSource;
  /** Content before the text: a unit, a protocol. It replaces `icon`. */
  leading?: Snippet;
  /** Content after the text. */
  trailing?: Snippet;
  /** Fires on every edit the user makes, not when the prop is changed from outside. */
  onvaluechange?: (value: string, detail: TextInputChangeDetail) => void;
  /** Fires on Enter and on blur, when the text differs from the last text it reported. */
  onvaluecommit?: (value: string, detail: TextInputCommitDetail) => void;
  class?: ClassValue | null;
  classes?: TextInputClasses;
  ref?: HTMLInputElement | null;
}
