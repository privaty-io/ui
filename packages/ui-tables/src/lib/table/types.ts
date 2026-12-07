import type { Density, Key, LabelPlacement } from "@privaty/ui";
import type { FormController, FormOptions, SubmitButtonEnabledWhen } from "@privaty/ui-forms";
import type { Snippet } from "svelte";
import type { ClassValue, HTMLTableAttributes } from "svelte/elements";
import type { TableController } from "../controller/controller.svelte.js";
import type {
  TableExpandedChangeDetail,
  TablePageChangeDetail,
  TablePageSizeChangeDetail,
  TableProcessing,
  TableRows,
  TableSortChangeDetail,
  TableSortTerm,
} from "../data/types.js";
import type {
  TableEditing,
  TableEditingChangeDetail,
  TableEditorValues,
  TableFormContentArgs,
  TableUpdateDetail,
} from "../editor/types.js";
import type { tableRecipe } from "../theme/recipes.js";

/** Classes for the parts of a table, by the part's name in camelCase. */
export type TableClasses = {
  [Part in keyof (typeof tableRecipe)["parts"]]?: ClassValue | null;
};

export interface TableEmptyArgs {
  /** The table's prop of that name. */
  filtered: boolean;
}

export interface TableDetailArgs<Row> {
  row: Row;
  key: Key;
}

export interface TableActionsArgs<Row> {
  row: Row;
  /** `undefined` for a row without a key of its own, which the table warns of. */
  key: Key | undefined;
  /** Renders the table's own actions for the row. Place it among yours, or leave it out. */
  defaults: Snippet;
}

/** What the question before a delete says. What is left out is the table's label. */
export interface TableDeleteConfirmation {
  title?: string;
  description?: string;
  confirmLabel?: string;
  /**
   * For a delete that must not happen by mistake: the text the user has to type before the
   * confirm action is available. An empty one is the same as none.
   */
  confirmPhrase?: string;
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
  /**
   * Who sorts and pages. `"internal"`, the default: the table, and `rows` holds every row.
   * `"external"`: `rows` holds the rows of the current order and page, and the table only
   * reports what the user asked for.
   */
  processing?: TableProcessing;
  /** Bindable. The order. The table writes a new list and never changes this one. */
  sort?: readonly TableSortTerm[];
  /** Shows the rows one page at a time, with a pagination under the table. */
  paginated?: boolean;
  /** Bindable. The current page, counted from 1. */
  page?: number;
  /** Bindable. Rows per page. `undefined` is 25. */
  pageSize?: number;
  /** Offers a choice of page size, with these choices. */
  pageSizeOptions?: readonly number[];
  /** How many rows there are before paging. Needed under external processing, and read there alone. */
  total?: number;
  /** Bindable. The keys of the rows whose detail is open. The table writes a new list. */
  expanded?: Key[];
  /**
   * Bindable. The open editor: `null`, `{ mode: "create" }` or `{ mode: "edit", key }`. One is
   * open at a time. The table sets it back to `null` where it cannot open what it names.
   */
  editing?: TableEditing;
  /**
   * Checks the values of an editor in the browser before they are saved, with `oncreate` and
   * `onupdate`. Without it the answer of the API is the one validation.
   */
  editorSchema?: FormOptions<TableEditorValues, unknown>["schema"];
  /**
   * The other way to save: gives each editor its form, from `createForm` or `remoteForm`.
   * Called once as an editor opens, with the row, or with `undefined` for a new one. The
   * table sets the form's values from the columns.
   */
  editorForm?: (row: Row | undefined) => FormController;
  /** Rows can be created. Default: `oncreate` or `editorForm` is given. */
  creatable?: boolean;
  /** Rows can be edited. Default: `onupdate` or `editorForm` is given. */
  editable?: boolean;
  /**
   * How the controls of an editor show their label. Default `"floating"`: the row that is
   * edited is taller than the others. `"hidden"` keeps it as tall, with the names in the
   * column headers alone.
   */
  editorLabelPlacement?: LabelPlacement;
  /** When an editor's save action can be pressed. Default: as a `SubmitButton`. */
  saveEnabledWhen?: SubmitButtonEnabledWhen;
  /** Holds the table's state outside it. A prop that is given wins over it, for that prop. */
  controller?: TableController;
  /** A header was pressed. */
  onsortchange?: (sort: readonly TableSortTerm[], detail: TableSortChangeDetail) => void;
  /** The table wrote `page`: `detail.reason` says why. */
  onpagechange?: (page: number, detail: TablePageChangeDetail) => void;
  /** A page size was chosen. `onpagechange` follows where that moved the page. */
  onpagesizechange?: (pageSize: number, detail: TablePageSizeChangeDetail) => void;
  /** A row's detail was opened or closed. */
  onexpandedchange?: (keys: Key[], detail: TableExpandedChangeDetail) => void;
  /**
   * Deletes a row, and puts a Delete action on every row. The table removes nothing: the row
   * leaves when `rows` no longer holds it. While a promise it returns is pending the action
   * is busy; one that rejects is the page's to report.
   */
  ondelete?: (row: Row) => unknown;
  /**
   * Asks before `ondelete` is called. Default `true`. An object gives the question its words,
   * a function gives them for the row, and either may ask for a phrase to be typed.
   */
  confirmDelete?: boolean | TableDeleteConfirmation | ((row: Row) => TableDeleteConfirmation);
  /**
   * Saves a new row, and puts an Add action in the header of the actions. The table adds
   * nothing: the row is there when `rows` holds it. While a promise it returns is pending
   * the editor is busy; one that rejects leaves it open, with what the form reads of it.
   */
  oncreate?: (values: TableEditorValues) => unknown;
  /** Saves a row that was edited, and puts an Edit action on every row. As `oncreate`. */
  onupdate?: (values: TableEditorValues, detail: TableUpdateDetail<Row>) => unknown;
  /** The table wrote `editing`: `detail.reason` says why. */
  oneditingchange?: (editing: TableEditing, detail: TableEditingChangeDetail) => void;
  /** Sets the density of the table and of everything in it. Default: what surrounds it. */
  density?: Density;
  /** The `field` of the column to scroll to when the table first shows. */
  initialColumn?: string;
  /** A CSS length for the actions column. Without it the column is as wide as its actions. */
  actionsWidth?: string;
  /** The `Column`s, and nothing else. */
  children: Snippet;
  /** Makes every row expandable: rendered under a row whose detail is open. */
  detail?: Snippet<[TableDetailArgs<Row>]>;
  /** Replaces what a row's actions cell holds, and gives the table an actions column. */
  actions?: Snippet<[TableActionsArgs<Row>]>;
  /**
   * Rendered inside the form of an editor, beside its actions: for a `HiddenInput` and
   * whatever else the form needs that no column holds.
   */
  formContent?: Snippet<[TableFormContentArgs<Row>]>;
  /** Replaces what an empty table shows. */
  empty?: Snippet<[TableEmptyArgs]>;
  class?: ClassValue | null;
  classes?: TableClasses;
  /** Bindable. The `<table>`. */
  ref?: HTMLTableElement | null;
}
