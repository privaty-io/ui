import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { IconSource, Size } from "../types.js";

/** The variants of a badge. Extended by declaration merging, as `ButtonVariants` is. */
export interface BadgeVariants {
  soft: true;
  solid: true;
  outline: true;
  dot: true;
}
export type BadgeVariant = keyof BadgeVariants;

/**
 * The tones of a badge. A project tone is one entry under `recipes.badge.tones` that assigns the
 * `--ui-badge-*` colors, and its name here.
 */
export interface BadgeTones {
  neutral: true;
  accent: true;
  info: true;
  positive: true;
  warning: true;
  critical: true;
}
export type BadgeTone = keyof BadgeTones;

export interface BadgeClasses {
  dot?: ClassValue | null;
  icon?: ClassValue | null;
  label?: ClassValue | null;
}

export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, "class"> {
  /** What the status means. Default `neutral`. The text has to say it too. */
  tone?: BadgeTone;
  /** How loud it is. Default `soft`. */
  variant?: BadgeVariant;
  /** Default `md`. It does not follow density. */
  size?: Size;
  /** Leading icon. Not rendered with `variant="dot"`, where the dot is the leading mark. */
  icon?: IconSource;
  children: Snippet;
  class?: ClassValue | null;
  classes?: BadgeClasses;
  ref?: HTMLSpanElement | null;
}
