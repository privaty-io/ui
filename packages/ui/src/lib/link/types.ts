import type { Snippet } from "svelte";
import type { ClassValue, HTMLAnchorAttributes } from "svelte/elements";
import type { ButtonTone, ButtonVariant } from "../button/types.js";
import type { IconSource, Size } from "../types.js";

export interface LinkClasses {
  icon?: ClassValue | null;
  label?: ClassValue | null;
  trailingIcon?: ClassValue | null;
  externalHint?: ClassValue | null;
}

/** Mark the link of the page the user is on with `aria-current="page"`; the recipe styles it. */
export interface LinkProps extends Omit<HTMLAnchorAttributes, "class" | "href"> {
  href: string;
  /** Default `text`, for links in running text. The others make it look like a button. */
  variant?: ButtonVariant;
  /** Default `neutral`. */
  tone?: ButtonTone;
  /** As on a button. The `text` variant takes its size from the text around it. */
  size?: Size;
  /** Opens in a new tab and says so: `target`, `rel`, an icon and a hidden hint. */
  external?: boolean;
  /** Renders without `href`, so it cannot be followed or focused, and is marked as disabled. */
  disabled?: boolean;
  /** Leading icon. With an `aria-label` and no children, the link is icon-only and square. */
  icon?: IconSource;
  /** With `external`, it replaces the external-link icon. */
  trailingIcon?: IconSource;
  /** The link text. Leave it out only for an icon-only link with an `aria-label`. */
  children?: Snippet;
  class?: ClassValue | null;
  classes?: LinkClasses;
  ref?: HTMLAnchorElement | null;
}
