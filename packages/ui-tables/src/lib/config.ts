import type { IconSource, UiConfig } from "@privaty/ui";
import type { RecipeOverride } from "@privaty/ui/recipes";
import ArrowDown from "@lucide/svelte/icons/arrow-down";
import ArrowUp from "@lucide/svelte/icons/arrow-up";
import Pencil from "@lucide/svelte/icons/pencil";
import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
import Trash from "@lucide/svelte/icons/trash-2";
import type { ColumnProps } from "./column/types.js";
import type { TableProps } from "./table/types.js";
import type { tableRecipe } from "./theme/recipes.js";

/** Every string a table writes by itself. */
export interface TableLabels {
  /** The title of a table without rows. */
  empty: string;
  /** The same where the rows are what a filter left (`filtered`). */
  emptyFiltered: string;
  /** Said while rows load. */
  loading: string;
  /** The header of the actions column. */
  actions: string;
  /** The name of a row's detail toggle, and of its column. */
  details: string;
  add: string;
  edit: string;
  save: string;
  reset: string;
  cancel: string;
  delete: string;
  deleteTitle: string;
  deleteDescription: string;
  /** Said when a header changed the order. */
  sorted: (label: string, direction: "asc" | "desc") => string;
  /** Said when a header took the order away. */
  unsorted: string;
  /** Said when rows have loaded again. */
  rowCount: (count: number) => string;
  /** The rows on screen and how many there are in all, beside the pagination. */
  rowSummary: (from: number, to: number, total: number) => string;
}

/** The icons a table adds to those of core. */
export interface TableIcons {
  sortAscending: IconSource;
  sortDescending: IconSource;
  edit: IconSource;
  delete: IconSource;
  reset: IconSource;
}

// A group of labels and an icon are optional here: core's defaults hold nothing of this
// package's, and a table reads its own default where the config says nothing.
declare module "@privaty/ui" {
  interface UiLabels {
    table?: TableLabels;
  }
  interface UiIcons {
    sortAscending?: IconSource;
    sortDescending?: IconSource;
    edit?: IconSource;
    delete?: IconSource;
    reset?: IconSource;
  }
  interface UiDefaults {
    Table?: Pick<TableProps<unknown>, "density">;
    Column?: Pick<ColumnProps<unknown>, "align" | "sortable">;
  }
  interface UiRecipes {
    table?: RecipeOverride<typeof tableRecipe>;
  }
}

const labels: TableLabels = {
  empty: "No rows",
  emptyFiltered: "No rows match the filter",
  loading: "Loading rows",
  actions: "Actions",
  details: "Details",
  add: "Add row",
  edit: "Edit",
  save: "Save",
  reset: "Reset",
  cancel: "Cancel",
  delete: "Delete",
  deleteTitle: "Delete this row?",
  deleteDescription: "This cannot be undone.",
  sorted: (label, direction) =>
    `Sorted by ${label}, ${direction === "asc" ? "ascending" : "descending"}`,
  unsorted: "Sorting removed",
  rowCount: (count) => (count === 1 ? "1 row" : `${String(count)} rows`),
  rowSummary: (from, to, total) => `${String(from)}\u2013${String(to)} of ${String(total)}`,
};

/**
 * The table's labels under a config: its own, with what the config says in their place. Call it
 * where a label is used, so the label follows a change of config.
 */
export function tableLabels(config: UiConfig): TableLabels {
  // A project may set a few of them: a group is merged key by key.
  return { ...labels, ...config.labels.table };
}

/** The table's icons under a config, in the same way. */
export function tableIcons(config: UiConfig): TableIcons {
  const { icons } = config;
  return {
    sortAscending: icons.sortAscending ?? ArrowUp,
    sortDescending: icons.sortDescending ?? ArrowDown,
    edit: icons.edit ?? Pencil,
    delete: icons.delete ?? Trash,
    reset: icons.reset ?? RotateCcw,
  };
}
