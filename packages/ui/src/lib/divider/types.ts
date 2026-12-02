import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { Orientation } from "../types.js";

export interface DividerClasses {
  line?: ClassValue | null;
  label?: ClassValue | null;
}

/** For a line that separates nothing a listener needs to know about, pass `aria-hidden="true"`. */
export interface DividerProps extends Omit<HTMLAttributes<HTMLDivElement>, "class"> {
  /** The direction of the line. Default `horizontal`. A vertical one needs a flex or grid parent. */
  orientation?: Orientation;
  /** Short text set into the line. Horizontal only. */
  children?: Snippet;
  class?: ClassValue | null;
  classes?: DividerClasses;
  ref?: HTMLDivElement | null;
}
