import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { Size } from "../types.js";

export interface PaginationClasses {
  pageSize?: ClassValue | null;
  list?: ClassValue | null;
  first?: ClassValue | null;
  previous?: ClassValue | null;
  item?: ClassValue | null;
  ellipsis?: ClassValue | null;
  next?: ClassValue | null;
  last?: ClassValue | null;
  status?: ClassValue | null;
}

/** The second argument of the callbacks. It holds nothing yet. */
export type PaginationChangeDetail = Record<string, never>;

export interface PaginationProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "children"> {
  /** Bindable. The current page, counted from 1. `undefined` is page 1. */
  page?: number;
  /** The number of pages. Give this, or `total`. */
  pageCount?: number;
  /** The number of rows: there are then as many pages as they fill at `pageSize`. */
  total?: number;
  /** Bindable. Rows per page, for `total` and for the select of sizes. `undefined` is 25. */
  pageSize?: number;
  /** Shows a select of the page size, with these choices. */
  pageSizeOptions?: readonly number[];
  /** Page numbers shown on each side of the current one. Default 1. */
  siblings?: number;
  /** Page numbers always shown at the start and at the end. Default 1. */
  boundaries?: number;
  /** Adds controls for the first and the last page. */
  firstLast?: boolean;
  /**
   * Makes every control a link to its page. The browser then navigates: the component writes
   * no `page` and calls no `onpagechange`.
   */
  href?: (page: number) => string;
  /**
   * Makes every control unavailable, as while a page loads. They keep the focus they have:
   * it is `aria-disabled`, not the native attribute.
   */
  disabled?: boolean;
  /** As tall as a button of that size. */
  size?: Size;
  /** The user went to a page. Not called for links. */
  onpagechange?: (page: number, detail: PaginationChangeDetail) => void;
  /** The user chose a page size. `onpagechange` follows when that moved the page. */
  onpagesizechange?: (pageSize: number, detail: PaginationChangeDetail) => void;
  class?: ClassValue;
  classes?: PaginationClasses;
  ref?: HTMLElement | null;
}

export const paginationDefaultable = [
  "siblings",
  "boundaries",
  "firstLast",
  "size",
  "pageSize",
  "pageSizeOptions",
] as const;
