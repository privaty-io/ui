import type { Snippet } from "svelte";
import type { ClassValue, HTMLLiAttributes } from "svelte/elements";

export interface NavGroupClasses {
  label?: ClassValue | null;
  list?: ClassValue | null;
}

/**
 * A named group of `NavItem`s in a vertical `NavList`. Rest props go to its list item. In a
 * horizontal list its items stand in the row as if they were in no group.
 */
export interface NavGroupProps extends Omit<HTMLLiAttributes, "class" | "children"> {
  /** The name of the group, above its items. */
  label: string | Snippet;
  /** The `NavItem`s. */
  children: Snippet;
  class?: ClassValue | null;
  classes?: NavGroupClasses;
  /** Bindable. */
  ref?: HTMLLIElement | null;
}
