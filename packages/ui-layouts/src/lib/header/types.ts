import type { TileProps } from "@privaty/ui";
import type { Snippet } from "svelte";
import type { ClassValue } from "svelte/elements";

export interface HeaderClasses {
  leading?: ClassValue | null;
  brand?: ClassValue | null;
  title?: ClassValue | null;
  description?: ClassValue | null;
  content?: ClassValue | null;
  actions?: ClassValue | null;
}

/**
 * A bar across the top. Rest props go to its tile, which is the banner of the page: a second
 * header takes `role="region"` and an `aria-label`.
 */
export interface HeaderProps extends Omit<
  TileProps,
  "title" | "description" | "actions" | "headingLevel" | "children" | "classes"
> {
  /** The name of the product or the section. */
  title?: string | Snippet;
  /** A quiet line beside the title. The first thing to go where room is short. */
  description?: string | Snippet;
  /** Makes the brand a link to this address. */
  homeHref?: string;
  /** Adds core's `ThemeToggle` at the end of the actions. Default `false`. */
  themeToggle?: boolean;
  /** Before the brand: the place of a `SidebarToggle`. */
  leading?: Snippet;
  /** In the place of title and description: a logo, a home link of the project's own. */
  brand?: Snippet;
  /** The middle: a `NavList`, which lies in a row here, or a search field. */
  children?: Snippet;
  /** Controls at the end. */
  actions?: Snippet;
  classes?: HeaderClasses;
}
