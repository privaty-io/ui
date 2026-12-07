import type { Alignment } from "@privaty/ui";
import type { Snippet } from "svelte";
import type { ColumnCellArgs, ColumnClasses, ColumnSummaryArgs } from "./types.js";

/** A column as its table knows it. The getters read the column's props where they are asked. */
export interface ColumnEntry<Row> {
  /** Names the element that marks the column's place among the table's children. */
  readonly marker: string;
  readonly field: string;
  readonly label: string;
  readonly align: Alignment;
  readonly width: string | undefined;
  readonly pin: Alignment | undefined;
  readonly group: string | undefined;
  readonly rowHeader: boolean;
  readonly clippedFocusable: boolean;
  readonly sortable: boolean;
  readonly sortField: string | undefined;
  readonly compare: ((a: Row, b: Row) => number) | undefined;
  readonly classes: ColumnClasses | undefined;
  readonly cell: Snippet<[ColumnCellArgs<Row>]> | undefined;
  readonly summary: Snippet<[ColumnSummaryArgs<Row>]> | undefined;
  /** The column's value for a row. */
  value: (row: Row) => unknown;
  /** What a cell shows for it. */
  text: (value: unknown, row: Row) => string;
}
