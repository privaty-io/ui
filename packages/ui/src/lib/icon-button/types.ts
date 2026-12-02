import type { ClassValue, HTMLButtonAttributes } from "svelte/elements";
import type { ButtonTone, ButtonVariant } from "../button/types.js";
import type { IconSource, Size } from "../types.js";

/** `text` is left out: an underline needs text to sit under. */
export type IconButtonVariant = Exclude<ButtonVariant, "text">;

export interface IconButtonClasses {
  icon?: ClassValue | null;
  spinner?: ClassValue | null;
}

export interface IconButtonProps extends Omit<HTMLButtonAttributes, "class" | "type" | "children"> {
  icon: IconSource;
  /** The accessible name, and the text of the tooltip. */
  label: string;
  /** Shows `label` in a tooltip on hover and keyboard focus. Default `true`. */
  tooltip?: boolean;
  /** Default `ghost`. */
  variant?: IconButtonVariant;
  /** Default `neutral`. */
  tone?: ButtonTone;
  /** Without it the button takes the size in effect where it is used. Always square. */
  size?: Size;
  /** Default `button`. */
  type?: "button" | "submit" | "reset";
  /** Shows the spinner in place of the icon and ignores activation. */
  loading?: boolean;
  class?: ClassValue | null;
  classes?: IconButtonClasses;
  ref?: HTMLButtonElement | null;
}
