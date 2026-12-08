import type { IconSource } from "@privaty/ui";
import type { Snippet } from "svelte";
import type { ClassValue, HTMLAnchorAttributes, HTMLAttributes } from "svelte/elements";
import type { NavMatch } from "../nav/match.js";

/** How an item's `href` is compared with the current path. */
export type NavItemMatch = NavMatch;

export interface NavItemClasses {
  link?: ClassValue | null;
  icon?: ClassValue | null;
  label?: ClassValue | null;
  trailing?: ClassValue | null;
}

type LinkAttributes = Pick<
  HTMLAnchorAttributes,
  "target" | "rel" | "download" | "hreflang" | "referrerpolicy" | "ping"
>;

/**
 * One entry of a `NavList`: a link, or without `href` a button that acts by `onclick`. It
 * works out by itself whether it is the page being shown. Rest props go to the link or the
 * button, and `class` to the list item around it.
 */
export interface NavItemProps
  extends Omit<HTMLAttributes<HTMLElement>, "class" | "children">, LinkAttributes {
  /** Where it goes. Without it the item is a button. */
  href?: string;
  /** How `href` is compared with the current path. Default `prefix`. */
  match?: NavItemMatch;
  /** Says it in the place of the comparison, either way. */
  current?: boolean;
  /** Before the label, and what is left of the item in a collapsed sidebar. */
  icon?: IconSource;
  disabled?: boolean;
  /** The label. */
  children: Snippet;
  /** At the end of the row: a count, a badge. */
  trailing?: Snippet;
  class?: ClassValue | null;
  classes?: NavItemClasses;
  /** Bindable. The link or the button. */
  ref?: HTMLAnchorElement | HTMLButtonElement | null;
}
