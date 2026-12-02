import type { Snippet } from "svelte";
import type { ClassValue, HTMLButtonAttributes } from "svelte/elements";
import type { IconSource, Size } from "../types.js";

/**
 * The variants of a button, and of everything skinned by the button recipe. A project that adds
 * a variant to `recipes.button` in config adds its name here, so the prop accepts it:
 *
 *   declare module "@privaty/ui" {
 *     interface ButtonVariants { quiet: true }
 *   }
 */
export interface ButtonVariants {
  primary: true;
  secondary: true;
  ghost: true;
  text: true;
}
export type ButtonVariant = keyof ButtonVariants;

/** The tones of a button. Extended the same way as `ButtonVariants`. */
export interface ButtonTones {
  neutral: true;
  critical: true;
}
export type ButtonTone = keyof ButtonTones;

export interface ButtonClasses {
  icon?: ClassValue | null;
  label?: ClassValue | null;
  trailingIcon?: ClassValue | null;
  spinner?: ClassValue | null;
}

export interface ButtonProps extends Omit<HTMLButtonAttributes, "class" | "type"> {
  /** Emphasis. Default `secondary`. */
  variant?: ButtonVariant;
  /** `critical` for destructive actions. Default `neutral`. */
  tone?: ButtonTone;
  /** Without it the button takes the size in effect where it is used. */
  size?: Size;
  /** Default `button`: a button submits a form only when asked to. */
  type?: "button" | "submit" | "reset";
  /** Shows the spinner and ignores activation. The button stays focusable. */
  loading?: boolean;
  /** Leading icon. */
  icon?: IconSource;
  trailingIcon?: IconSource;
  /** The label. */
  children: Snippet;
  class?: ClassValue | null;
  classes?: ButtonClasses;
  ref?: HTMLButtonElement | null;
}
