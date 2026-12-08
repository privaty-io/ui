import type { PageScroll } from "../page/types.js";

/** A frame with a header, a scaffold and a footer in it, as a root layout has them. */
export interface FramePage {
  currentPath?: string;
  mainId?: string;
  skipLink?: boolean;
  /** A class for the frame: a height of its own inside a box. */
  frameClass?: string;
  /** A class for a box around the frame. */
  box?: string;
  /** Which scaffold stands in the frame. `two` is a mistake: two main areas. */
  scaffold?: "page" | "centered" | "none" | "two";
  scroll?: PageScroll;
  /** How many lines the scaffold holds. */
  lines?: number;
  /** Puts a plain box between the frame and the scaffold. */
  wrapped?: boolean;
  /** A value for a data attribute on the frame, which goes to the canvas with the rest. */
  mark?: string;
}

/** What the fixture hands back: the frame's element, as `bind:ref` gave it. */
export interface FrameHandle {
  element: () => HTMLDivElement | null | undefined;
}
