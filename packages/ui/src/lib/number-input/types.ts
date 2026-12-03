import type { Snippet } from "svelte";
import type { ClassValue, HTMLInputAttributes } from "svelte/elements";
import type {
  FieldContractProps,
  FieldPartClasses,
  OmittedInputAttributes,
} from "../field/types.js";
import type { IconSource } from "../types.js";

export interface NumberInputChangeDetail {
  /** `commit`: the number was clamped or rounded when it settled. */
  reason: "input" | "step" | "commit";
}

export interface NumberInputCommitDetail {
  reason: "blur" | "enter" | "step";
}

export interface NumberInputClasses extends FieldPartClasses {
  control?: ClassValue | null;
  leading?: ClassValue | null;
  input?: ClassValue | null;
  trailing?: ClassValue | null;
  steppers?: ClassValue | null;
  increment?: ClassValue | null;
  decrement?: ClassValue | null;
}

/**
 * A number, shown and typed the way the locale writes it, held as a plain `number`. Every
 * attribute it does not know goes to the visible `<input>`.
 */
export interface NumberInputProps
  extends Omit<HTMLInputAttributes, OmittedInputAttributes | "name">, FieldContractProps {
  /** Bindable. `null` is no number; `undefined` is read as `null`. */
  value?: number | null;
  /** What a form reset returns to. Default: the value it mounted with. */
  defaultValue?: number | null;
  /** The smallest value. Enforced when the value settles, not while it is typed. */
  min?: number;
  /** The largest value. */
  max?: number;
  /** How far one arrow key or stepper press moves the value. It does not limit what is typed. Default `1`. */
  step?: number;
  /** How far PageUp and PageDown move it. Default: ten steps. */
  largeStep?: number;
  /** How the number is written and read: fraction digits, grouping, percent, currency, unit. */
  formatOptions?: Intl.NumberFormatOptions;
  /** Shows the increment and decrement buttons. Default `true`. */
  steppers?: boolean;
  /** The value is submitted under this name, as a plain number string, by a hidden input. */
  name?: string;
  /** At the start of the box. */
  icon?: IconSource;
  /** Content before the number. It replaces `icon`. */
  leading?: Snippet;
  /** Content after the number, before the steppers: a unit. */
  trailing?: Snippet;
  /** Fires on every change the user makes. */
  onvaluechange?: (value: number | null, detail: NumberInputChangeDetail) => void;
  /** Fires with the settled value, clamped and rounded, when it differs from the last one reported. */
  onvaluecommit?: (value: number | null, detail: NumberInputCommitDetail) => void;
  class?: ClassValue | null;
  classes?: NumberInputClasses;
  ref?: HTMLInputElement | null;
}
