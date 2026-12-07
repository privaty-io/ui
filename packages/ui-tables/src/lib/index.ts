// Public module of `@privaty/ui-tables`. The specs in specs/tables say what goes here.
export { default as Column } from "./column/column.svelte";
export { default as Table } from "./table/table.svelte";
export { TableController, type TableControllerState } from "./controller/controller.svelte.js";
export type { TableIcons, TableLabels } from "./config.js";
export type {
  ColumnCellArgs,
  ColumnClasses,
  ColumnProps,
  ColumnSummaryArgs,
} from "./column/types.js";
export type {
  ColumnEditorArgs,
  ColumnEditorGroup,
  ColumnWiredProps,
  ColumnWiring,
  TableEditing,
  TableEditingChangeDetail,
  TableEditingChangeReason,
  TableEditorValues,
  TableFormContentArgs,
  TableUpdateDetail,
} from "./editor/types.js";
export type {
  TableExpandedChangeDetail,
  TablePageChangeDetail,
  TablePageChangeReason,
  TablePageSizeChangeDetail,
  TableProcessing,
  TableRowOf,
  TableRows,
  TableRowsSource,
  TableSortChangeDetail,
  TableSortDirection,
  TableSortTerm,
} from "./data/types.js";
export type {
  TableActionsArgs,
  TableClasses,
  TableDeleteConfirmation,
  TableDetailArgs,
  TableEmptyArgs,
  TableProps,
} from "./table/types.js";
