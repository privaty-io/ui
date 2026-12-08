import type { TileProps } from "@privaty/ui";
import type { Snippet } from "svelte";
import type { ClassValue } from "svelte/elements";

/** What scrolls: the content inside the page, or the page as a whole. */
export type PageScroll = "content" | "page";

export interface PageClasses {
  /** Lands on the root of the page's header. */
  header?: ClassValue | null;
  content?: ClassValue | null;
}

/**
 * The plain scaffold: one main surface in the space the layout leaves. Rest props go to its
 * root, the tile's own (`flush`, `variant`) included; with `bare` there is no tile to take those.
 */
export interface PageProps extends Omit<
  TileProps,
  "title" | "description" | "actions" | "headingLevel" | "children" | "classes"
> {
  /** The page's heading. Renders a `PageHeader` first in the page, and names the main area. */
  title?: string | Snippet;
  /** Supporting text under the title. Needs `title`. */
  description?: string | Snippet;
  /** Controls at the end of the header. Needs `title`. */
  actions?: Snippet;
  /**
   * `content`, the default, pins the page to its space and scrolls what is in it, so the bars
   * around it stay in view. `page` lets it grow, and the page as a whole scrolls.
   */
  scroll?: PageScroll;
  /** No tile and no content column: the page's own tiles stand on the canvas. */
  bare?: boolean;
  children: Snippet;
  classes?: PageClasses;
}
