import type { Snippet } from "svelte";
import type { ClassValue, HTMLInputAttributes } from "svelte/elements";
import type {
  FieldContractProps,
  FieldPartClasses,
  OmittedInputAttributes,
} from "../field/types.js";
import type { IconSource } from "../types.js";

export interface PasswordInputChangeDetail {
  reason: "input";
}

export interface PasswordInputCommitDetail {
  reason: "blur" | "enter";
}

/** Empty for now. It is there so that a reason can be added without changing the signature. */
export type PasswordInputRevealDetail = Record<string, never>;

export interface PasswordInputClasses extends FieldPartClasses {
  control?: ClassValue | null;
  leading?: ClassValue | null;
  input?: ClassValue | null;
  reveal?: ClassValue | null;
}

/**
 * A password or another secret, masked unless revealed. Every attribute it does not know goes to
 * the `<input>`.
 */
export interface PasswordInputProps
  extends Omit<HTMLInputAttributes, OmittedInputAttributes | "autocomplete">, FieldContractProps {
  /** Bindable. `undefined` is read as empty; the component writes `""`. */
  value?: string;
  /** What a form reset returns to. Default: the text it mounted with. */
  defaultValue?: string;
  /** Bindable. Whether the text is shown in the clear. Default `false`. */
  revealed?: boolean;
  /** Whether the toggle is offered at all. Default `true`. */
  revealable?: boolean;
  /**
   * What the field is to the browser and to password managers. There is no default: the two
   * password values mean opposite things, and a wrong guess fills a new password with the old.
   */
  autocomplete?: "current-password" | "new-password" | "one-time-code" | "off";
  /** Typing and pasting stop at this many characters. */
  maxlength?: number;
  /** At the start of the box. */
  icon?: IconSource;
  /** Content before the text. It replaces `icon`. */
  leading?: Snippet;
  /** Fires on every edit the user makes. */
  onvaluechange?: (value: string, detail: PasswordInputChangeDetail) => void;
  /** Fires on Enter and on blur, when the text differs from the last text it reported. */
  onvaluecommit?: (value: string, detail: PasswordInputCommitDetail) => void;
  /** Fires when the user shows or hides the text, not when the form masks it again. */
  onrevealedchange?: (revealed: boolean, detail: PasswordInputRevealDetail) => void;
  class?: ClassValue | null;
  classes?: PasswordInputClasses;
  ref?: HTMLInputElement | null;
}
