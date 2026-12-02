import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { Size } from "../types.js";

export interface SpinnerClasses {
  icon?: ClassValue | null;
  label?: ClassValue | null;
}

/**
 * With `aria-hidden="true"` the spinner is a picture only: it renders no label and announces
 * nothing. Use that where whatever shows it already says what is happening.
 */
export interface SpinnerProps extends Omit<HTMLAttributes<HTMLSpanElement>, "class" | "children"> {
  /** What is announced. Default `labels.spinner.label`; say what is loading when it is known. */
  label?: string;
  /** Without it the spinner is as large as an icon in a control where it is used. */
  size?: Size;
  class?: ClassValue | null;
  classes?: SpinnerClasses;
  ref?: HTMLSpanElement | null;
}
