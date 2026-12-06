// Public module of `@privaty/ui-tables`. The specs in specs/tables say what goes here.
export { default as Column } from "./column/column.svelte";
export { default as Table } from "./table/table.svelte";
export type { TableIcons, TableLabels } from "./config.js";
export type {
  ColumnCellArgs,
  ColumnClasses,
  ColumnProps,
  ColumnSummaryArgs,
} from "./column/types.js";
export type { TableRowOf, TableRows, TableRowsSource } from "./data/types.js";
export type { TableClasses, TableEmptyArgs, TableProps } from "./table/types.js";
