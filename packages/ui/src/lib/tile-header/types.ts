import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { HeadingLevel } from "../types.js";

export interface TileHeaderClasses {
  title?: ClassValue | null;
  description?: ClassValue | null;
  actions?: ClassValue | null;
}

export interface TileHeaderProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "class" | "title" | "children"
> {
  /** The tile's visible name. Inside a `Tile` it is also the tile's accessible name. */
  title: string | Snippet;
  /** Muted text under the title. */
  description?: string | Snippet;
  /** Controls at the end of the row. */
  actions?: Snippet;
  /** Which heading element the title is. Default 2, and 3 inside an inset tile. */
  headingLevel?: HeadingLevel;
  class?: ClassValue | null;
  classes?: TileHeaderClasses;
  ref?: HTMLDivElement | null;
}
