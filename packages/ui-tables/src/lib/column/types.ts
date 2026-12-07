import type { Alignment } from "@privaty/ui";
import type { Snippet } from "svelte";
import type { ClassValue } from "svelte/elements";
import type { ColumnEditorArgs, ColumnEditorGroup } from "../editor/types.js";

/** Classes for what a table renders for one column, added after the table's own `classes`. */
export interface ColumnClasses {
  header?: ClassValue | null;
  cell?: ClassValue | null;
  summary?: ClassValue | null;
}

export interface ColumnCellArgs<Row> {
  row: Row;
  /** What `accessor` gave for the row. */
  value: unknown;
  /** What the cell would have shown. */
  text: string;
}

export interface ColumnSummaryArgs<Row> {
  /** The rows that are shown. */
  rows: readonly Row[];
  /** Every row the table holds, before paging. */
  allRows: readonly Row[];
}

/**
 * One column of the `Table` it is written in. It renders nothing itself: the table renders its
 * header, its cells and its summary from what is declared here.
 *
 * The row type comes from the first function whose parameter says it:
 * `accessor={(product: Product) => product.supplier.name}`. A column with only `field` needs none.
 */
export interface ColumnProps<Row> {
  /** Names the column within its table, and the property of a row it shows. Unique per table. */
  field: string;
  /** The header's text. */
  label: string;
  /** The column's value for a row. Default: the row's property named by `field`. */
  accessor?: (row: Row) => unknown;
  /** Turns the value into the cell's text. A number is not formatted without it. */
  format?: (value: unknown, row: Row) => string;
  /** Of header, cells and summary. `"end"` for numbers. Default `"start"`. */
  align?: Alignment;
  /** A CSS length. The column is exactly that wide, and text that is too long is clipped. */
  width?: string;
  /** Keeps the column at that edge while the others scroll sideways. Needs a `width`. */
  pin?: Alignment;
  /** Columns next to each other with one group share a header above theirs. */
  group?: string;
  /** This column says which row it is: its cells are row headers. */
  rowHeader?: boolean;
  /**
   * A cell whose text is clipped is a tab stop, so the keyboard reaches the full text. Turn it
   * off only where the row shows the same text elsewhere. Default `true`.
   */
  clippedFocusable?: boolean;
  /** The header becomes a control that orders the rows by this column. */
  sortable?: boolean;
  /** The name the order goes by in the table's `sort`, where that is not `field`. */
  sortField?: string;
  /** Two rows in ascending order. For a table that sorts its rows itself (internal processing). */
  compare?: (a: Row, b: Row) => number;
  /** The column's control has to be filled in: it is told so, and the header is marked. */
  required?: boolean;
  /** What the column's field starts as in the editor of a new row. Empty without it. */
  createValue?: unknown;
  /**
   * What the column's field starts as in the editor of a row, where the control needs another
   * form of the value than the cell shows. Default: what `accessor` gives.
   */
  editValue?: (row: Row) => unknown;
  /** The form path the column's control is wired to. Default: `field`. */
  editField?: string;
  /**
   * Makes the column a range column: the form path of the range's end, with `editField` as
   * its start. The column's value is then `{ start, end }`, and its control is wired with
   * `wire.range()`.
   */
  editEndField?: string;
  /** Makes the column's field one entry of a list in the form. */
  editorGroup?: ColumnEditorGroup;
  classes?: ColumnClasses;
  /**
   * The column's control in the row that is edited, and in the row for a new one. With it
   * the column can be edited. Spread what `wire` gives onto the control:
   * `<TextInput {...wire.field()} />`.
   */
  editor?: Snippet<[ColumnEditorArgs<Row>]>;
  /** Replaces what a cell shows. */
  cell?: Snippet<[ColumnCellArgs<Row>]>;
  /** The column's cell in the summary row, which exists once a column has one. */
  summary?: Snippet<[ColumnSummaryArgs<Row>]>;
}
