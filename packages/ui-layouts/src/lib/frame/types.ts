import type { CanvasProps } from "@privaty/ui";
import type { ClassValue } from "svelte/elements";

export interface FrameClasses {
  skipLink?: ClassValue | null;
}

/** The column an application lives in. Rest props go to the canvas element. */
export interface FrameProps extends CanvasProps {
  /**
   * The path of the page being shown: in SvelteKit `page.url.pathname`. Every navigation item
   * inside compares its `href` with it.
   */
  currentPath?: string;
  /** The id scaffolds give their main area, and where the skip link leads. Default `main`. */
  mainId?: string;
  /** Renders the skip link, first in the frame. Default `true`. */
  skipLink?: boolean;
  classes?: FrameClasses;
}
