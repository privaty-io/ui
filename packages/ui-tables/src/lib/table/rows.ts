import type { Key } from "@privaty/ui";
import type { TableRows, TableRowsSource } from "../data/types.js";

// The rows a table is given, as it shows them. Nothing here touches the page.

export function isSource<Row>(rows: TableRows<Row>): rows is TableRowsSource<Row> {
  return !Array.isArray(rows);
}

/** A row's `id`, which is its key where the table is given no `rowKey`. */
export function idOf(row: unknown): Key | undefined {
  if (typeof row !== "object" || row === null || !("id" in row)) return undefined;
  const { id } = row;
  return typeof id === "string" || typeof id === "number" ? id : undefined;
}

/** A row with its key, and the name its markup is kept by. */
export interface KeyedRow<Row> {
  readonly row: Row;
  /** `undefined` for a row without a key, and for one whose key an earlier row has. */
  readonly key: Key | undefined;
  /** Unique among the rows, whatever their keys are. */
  readonly name: string;
}

export type KeyProblem = "missing" | "duplicate";

/** What a table says of each in development. */
export const keyProblems: Record<KeyProblem, string> = {
  missing: "a row has no key. Give the rows an `id`, or the table a `rowKey`.",
  duplicate: "two rows have the same key. A row's key says which row it is, across reloads too.",
};

/**
 * Each row with its key. A row without one and a row with the key of another are still shown,
 * under a name of their place, and `complain` hears of the first of each kind.
 */
export function keyed<Row>(
  rows: readonly Row[],
  rowKey: ((row: Row) => Key) | undefined,
  complain?: (problem: KeyProblem, row: Row) => void,
): KeyedRow<Row>[] {
  const seen = new Set<string>();
  const told = new Set<KeyProblem>();
  return rows.map((row, index) => {
    const key = rowKey ? rowKey(row) : idOf(row);
    // A text and a number that read alike are two keys.
    const name = key === undefined ? undefined : `${typeof key}:${String(key)}`;
    if (name !== undefined && !seen.has(name)) {
      seen.add(name);
      return { row, key, name };
    }
    const problem: KeyProblem = name === undefined ? "missing" : "duplicate";
    if (!told.has(problem)) complain?.(problem, row);
    told.add(problem);
    return { row, key: undefined, name: `place:${String(index)}` };
  });
}

/**
 * What the ids of a row's parts start with: the table's id and the row's name. A key may hold
 * a space, and an id may not.
 */
export function rowId(table: string, name: string): string {
  return `${table}-${encodeURIComponent(name)}`;
}

/** What a cell shows of a value that no `format` was given for. A number gains no separators. */
export function textOf(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  // oxlint-disable-next-line typescript/no-base-to-string -- what a value reads as is the value's to say, as a date does
  return String(value);
}

/** The value a column without an `accessor` shows: the row's property of that name. */
export function propertyOf(row: unknown, field: string): unknown {
  if (typeof row !== "object" || row === null) return undefined;
  return Reflect.get(row, field);
}
