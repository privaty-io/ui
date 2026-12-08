import type { TileProps } from "@privaty/ui";
import type { Snippet } from "svelte";
import type { ClassValue } from "svelte/elements";

export interface FooterClasses {
  content?: ClassValue | null;
  trailing?: ClassValue | null;
}

/**
 * A quiet bar of fine print at the bottom. Rest props go to its tile, which is the content info
 * of the page: the status bar of a section takes `role="region"` and an `aria-label`.
 */
export interface FooterProps extends Omit<
  TileProps,
  "title" | "description" | "actions" | "headingLevel" | "children" | "classes"
> {
  /** The content at the start. */
  children?: Snippet;
  /** Content docked to the end. */
  trailing?: Snippet;
  classes?: FooterClasses;
}
