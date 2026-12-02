import { getContext, setContext } from "svelte";
import type { HeadingLevel } from "../types.js";

// What a tile and the header inside it know about each other.

export interface TileContext {
  /**
   * Called by a header once it is in the page: its title names the tile. Returns what undoes it.
   */
  registerHeader: (titleId: string) => () => void;
  /** What the tile adds to its header's classes. */
  readonly headerClass: string;
  /** The heading level a title has in this tile when nothing else decides it. */
  readonly headingLevel: HeadingLevel;
}

const key = Symbol("privaty-ui.tile");

export function setTileContext(context: TileContext): void {
  setContext(key, context);
}

export function getTileContext(): TileContext | undefined {
  return getContext<TileContext | undefined>(key);
}
