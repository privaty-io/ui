import type { Orientation, Size } from "@privaty/ui";
import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";

/**
 * The variants of `NavList`. A project that adds a variant to `recipes.navList` in config adds
 * its name here, so the prop accepts it:
 *
 *   declare module "@privaty/ui-layouts" {
 *     interface NavListVariants { boxed: true }
 *   }
 */
export interface NavListVariants {
  ghost: true;
  underline: true;
}
export type NavListVariant = keyof NavListVariants;

export interface NavListClasses {
  list?: ClassValue | null;
}

/**
 * A list of places to go, as a navigation landmark. Rest props go to the `<nav>`: name it with
 * `aria-label` wherever the page has more than one.
 */
export interface NavListProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "children"> {
  /** Default: `horizontal` inside a `Header`, else `vertical`. */
  orientation?: Orientation;
  /** How the items look. Default `ghost`. */
  variant?: NavListVariant;
  /** The height of the items. Default: from the density. */
  size?: Size;
  /** The path of the page being shown, for this list, in the place of what the `Frame` says. */
  currentPath?: string;
  /** `NavItem`s and `NavGroup`s. */
  children: Snippet;
  class?: ClassValue | null;
  classes?: NavListClasses;
  /** Bindable. */
  ref?: HTMLElement | null;
}
