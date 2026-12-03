import type { Snippet } from "svelte";
import type { ClassValue, HTMLInputAttributes } from "svelte/elements";
import type {
  FieldContractProps,
  FieldPartClasses,
  OmittedInputAttributes,
} from "../field/types.js";
import type { IconSource } from "../types.js";

export interface SearchInputChangeDetail {
  reason: "input" | "clear";
}

export interface SearchInputCommitDetail {
  reason: "enter" | "clear";
}

export interface SearchInputClasses extends FieldPartClasses {
  control?: ClassValue | null;
  leading?: ClassValue | null;
  spinner?: ClassValue | null;
  input?: ClassValue | null;
  trailing?: ClassValue | null;
  clear?: ClassValue | null;
}

/**
 * The text of a search or a filter. What is searched, and when, is the consumer's. Every
 * attribute it does not know goes to the `<input>`.
 */
export interface SearchInputProps
  extends Omit<HTMLInputAttributes, OmittedInputAttributes>, FieldContractProps {
  /** Bindable. `undefined` is read as empty; the component writes `""`. */
  value?: string;
  /** What a form reset returns to. Default: the text it mounted with. */
  defaultValue?: string;
  /** The icon at the start of the box. Default: `search` from config. */
  icon?: IconSource;
  /** Shows a clear button while there is text. Default `true`. */
  clearable?: boolean;
  /**
   * Results for the current text are on their way. A spinner takes the icon's place; the field
   * stays fully usable.
   */
  loading?: boolean;
  /** Replaces the icon. */
  leading?: Snippet;
  /** Content after the text, before the clear button: a shortcut hint. */
  trailing?: Snippet;
  /** Fires on every edit the user makes. Filter as the user types from here. */
  onvaluechange?: (value: string, detail: SearchInputChangeDetail) => void;
  /** Fires on Enter, changed or not, and when the text is cleared. Never on blur. */
  onvaluecommit?: (value: string, detail: SearchInputCommitDetail) => void;
  class?: ClassValue | null;
  classes?: SearchInputClasses;
  ref?: HTMLInputElement | null;
}
