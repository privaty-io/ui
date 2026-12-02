import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { Size } from "../types.js";

/** The variants of a progress indicator. Extended by declaration merging, as `ButtonVariants` is. */
export interface ProgressVariants {
  bar: true;
  circle: true;
}
export type ProgressVariant = keyof ProgressVariants;

/**
 * The tones of a progress indicator. A project tone is one entry under `recipes.progress.tones`
 * that assigns `--ui-progress-color`, and its name here.
 */
export interface ProgressTones {
  neutral: true;
  accent: true;
  info: true;
  positive: true;
  warning: true;
  critical: true;
}
export type ProgressTone = keyof ProgressTones;

export interface ProgressClasses {
  label?: ClassValue | null;
  value?: ClassValue | null;
  track?: ClassValue | null;
  ring?: ClassValue | null;
  indicator?: ClassValue | null;
}

/**
 * Rest props and `ref` go to the track, which is the progressbar. It is not a live region:
 * announce completion or failure separately when the user needs to know.
 */
export interface ProgressProps extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "children"> {
  /** `circle` draws a ring instead of a bar. Default `bar`. */
  variant?: ProgressVariant;
  /** How far along, from 0 to `max`. `null`, or leaving it out, means the length is unknown. */
  value?: number | null;
  /** The value that means complete. Default 100. */
  max?: number;
  /** What is progressing. Leave it out only when `aria-label` or `aria-labelledby` names it. */
  label?: string | Snippet;
  /** Default `top`. `hidden` keeps the label for assistive technology only. */
  labelPlacement?: "top" | "hidden";
  /** Shows the value as text: at the end of the label row, or in the middle of the ring. */
  showValue?: boolean;
  /** The text for the value, on screen and for assistive technology. Default: a percentage. */
  formatValue?: (value: number, max: number) => string;
  /** Color of the indicator. Default `accent`. */
  tone?: ProgressTone;
  /** Thickness of the bar; diameter and thickness of the ring. Default `md`. */
  size?: Size;
  class?: ClassValue | null;
  classes?: ProgressClasses;
  ref?: HTMLDivElement | null;
}
