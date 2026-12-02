import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { Orientation } from "../types.js";

export type ScrollAreaOrientation = Orientation | "both";

/**
 * A scroll area that overflows and holds nothing focusable becomes a tab stop, so the keyboard
 * can scroll it. Name it with `aria-label` or `aria-labelledby` for that case.
 */
export interface ScrollAreaProps extends Omit<HTMLAttributes<HTMLDivElement>, "class"> {
  /** Which way it scrolls. Default `vertical`. */
  orientation?: ScrollAreaOrientation;
  /** Marks each edge that has content beyond it. */
  shadows?: boolean;
  children: Snippet;
  /** The size limit goes here (`max-h-80`, `h-full`). Without one it never scrolls. */
  class?: ClassValue | null;
  /** The scrolling element: read and set the scroll position on it. */
  ref?: HTMLDivElement | null;
}
