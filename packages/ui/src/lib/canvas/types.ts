import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";

export interface CanvasProps extends Omit<HTMLAttributes<HTMLDivElement>, "class"> {
  /** The tiles. */
  children: Snippet;
  /** The arrangement goes here: columns, rows, areas, or a switch to flex. */
  class?: ClassValue | null;
  ref?: HTMLDivElement | null;
}
