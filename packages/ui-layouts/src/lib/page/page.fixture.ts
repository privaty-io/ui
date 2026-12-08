import type { PageScroll } from "./types.js";

/** A page in a box with a height, with no frame around it. */
export interface PagePage {
  /** A class for the box: its height and width. */
  box?: string;
  title?: string;
  description?: string;
  actions?: boolean;
  scroll?: PageScroll;
  bare?: boolean;
  /** A class for the page: how a page without a tile arranges what it holds. */
  layout?: string;
  flush?: boolean;
  /** How many lines the page holds. */
  lines?: number;
  /** Puts a button among the lines. */
  button?: boolean;
  /** A style for the box: a token of the page. */
  style?: string;
  id?: string;
}
