import type { ColumnEntry } from "../column/entry.js";
import { textOf } from "../table/rows.js";
import type { TableSortChangeDetail, TableSortDirection, TableSortTerm } from "./types.js";

// The order of a table's rows: what a press on a header makes of it, and the rows in it.
// Nothing here touches the page.

type Sort = readonly TableSortTerm[];

/** The name a column's order goes by. */
export function sortFieldOf(column: { field: string; sortField: string | undefined }): string {
  return column.sortField ?? column.field;
}

export function directionOf(sort: Sort, field: string): TableSortDirection | undefined {
  return sort.find((term) => term.field === field)?.direction;
}

/**
 * The order after a press on the header of `field`: ascending, then descending, then none. One
 * column is sorted at a time, so the press replaces whatever else the order held.
 */
export function pressed(sort: Sort, field: string): TableSortChangeDetail & { sort: Sort } {
  const now = directionOf(sort, field);
  if (now === "desc") return { sort: [], field, direction: null };
  const direction = now === "asc" ? "desc" : "asc";
  return { sort: [{ field, direction }], field, direction };
}

const isEmpty = (value: unknown): boolean => value === null || value === undefined;

/** Two values in ascending order. An empty one comes after every value. */
export function ascending(a: unknown, b: unknown, collator: Intl.Collator): number {
  if (isEmpty(a) || isEmpty(b)) return Number(isEmpty(a)) - Number(isEmpty(b));
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return collator.compare(textOf(a), textOf(b));
}

type Step<Row> = (a: Row, b: Row) => number;

function stepOf<Row>(
  column: ColumnEntry<Row>,
  direction: TableSortDirection,
  collator: Intl.Collator,
): Step<Row> {
  const up: Step<Row> =
    column.compare ?? ((a, b) => ascending(column.value(a), column.value(b), collator));
  // Descending is ascending turned round, the empty values with it: they come first.
  return direction === "asc" ? up : (a, b) => up(b, a);
}

/**
 * The rows in the order `sort` asks for, as a new list: the rows given are never changed. A
 * term no column answers to cannot be applied, and `unknown` hears of it.
 */
export function ordered<Row>(
  rows: readonly Row[],
  sort: Sort,
  columns: readonly ColumnEntry<Row>[],
  locale: string | undefined,
  unknown?: (field: string) => void,
): readonly Row[] {
  const collator = new Intl.Collator(locale);
  const steps = sort.flatMap((term) => {
    const column = columns.find((candidate) => sortFieldOf(candidate) === term.field);
    if (!column) unknown?.(term.field);
    return column ? [stepOf(column, term.direction, collator)] : [];
  });
  if (steps.length === 0) return rows;
  return rows.toSorted((a, b) => steps.reduce((by, step) => (by === 0 ? step(a, b) : by), 0));
}
