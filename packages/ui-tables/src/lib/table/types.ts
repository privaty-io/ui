import type { Density, Key } from "@privaty/ui";
import type { Snippet } from "svelte";
import type { ClassValue, HTMLTableAttributes } from "svelte/elements";
import type { TableRows } from "../data/types.js";
import type { tableRecipe } from "../theme/recipes.js";

/** Classes for the parts of a table, by the part's name in camelCase. */
export type TableClasses = {
  [Part in keyof (typeof tableRecipe)["parts"]]?: ClassValue | null;
};

export interface TableEmptyArgs {
  /** The table's prop of that name. */
  filtered: boolean;
}

/**
 * A table of rows, with a `Column` child for each column. It fills the height of its container
 * and scrolls its rows inside, so give the container a height; without one it is as tall as its
 * rows.
 *
 * Name it with `aria-label`, or with `aria-labelledby` and the id of a heading. Every attribute
 * the component does not know goes to the `<table>`, and `class` to the root that frames it.
 *
 * Do not put a table inside an `{#if}` or an `{#await}` to show that its rows load: pass
 * `loading`, or a rows source. The table that stays is what keeps the scroll position.
 */
export interface TableProps<Row> extends Omit<HTMLTableAttributes, "class" | "children"> {
  /** An array, or a source that loads them. */
  rows: TableRows<Row>;
  /** A stable identity for each row. Default: the row's `id`. */
  rowKey?: (row: Row) => Key;
  /** The rows are being loaded again. A rows source says this itself. */
  loading?: boolean;
  /** The rows are what a filter left. It changes what an empty table says, and nothing else. */
  filtered?: boolean;
  /** Sets the density of the table and of everything in it. Default: what surrounds it. */
  density?: Density;
  /** The `field` of the column to scroll to when the table first shows. */
  initialColumn?: string;
  /** The `Column`s, and nothing else. */
  children: Snippet;
  /** Replaces what an empty table shows. */
  empty?: Snippet<[TableEmptyArgs]>;
  class?: ClassValue | null;
  classes?: TableClasses;
  /** Bindable. The `<table>`. */
  ref?: HTMLTableElement | null;
}
