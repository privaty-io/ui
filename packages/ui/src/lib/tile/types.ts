import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { HeadingLevel } from "../types.js";

/**
 * The variants of a tile. A project that adds one to `recipes.tile` in config adds its name here
 * by declaration merging, as for `ButtonVariants`.
 */
export interface TileVariants {
  surface: true;
  inset: true;
}
export type TileVariant = keyof TileVariants;

export interface TileClasses {
  /** Lands on the root of the tile's header. */
  header?: ClassValue | null;
}

/** A tile without a header is named with `aria-label` or `aria-labelledby`, or left unnamed. */
export interface TileProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "title"> {
  /** The visible heading. Renders a `TileHeader` first and names the tile. */
  title?: string | Snippet;
  /** Supporting text under the title. Needs `title`. */
  description?: string | Snippet;
  /** Controls at the end of the header row. Needs `title`. */
  actions?: Snippet;
  /** `surface`, the default, is a pane of the page. `inset` is a box inside a tile. */
  variant?: TileVariant;
  /** Heading level of the title. Default 2, and 3 for `inset`. */
  headingLevel?: HeadingLevel;
  /** No padding, for content that manages its own inset: a table, a list, an image. */
  flush?: boolean;
  children: Snippet;
  class?: ClassValue | null;
  classes?: TileClasses;
  ref?: HTMLElement | null;
}
