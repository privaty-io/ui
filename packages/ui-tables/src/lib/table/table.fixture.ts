import type { ColumnProps } from "../column/types.js";
import type { TableRows } from "../data/types.js";
import type { TableProps } from "./types.js";

// The page the tests of the table render: one table in a box, its columns from a list.

export interface Person {
  id: number;
  name: string;
  city: string | null;
  age: number;
  note?: string;
}

export type ColumnSpec = Omit<ColumnProps<Person>, "cell" | "summary"> & {
  /** A `cell` snippet that writes the row's name, the value and the text. */
  loud?: boolean;
  /** A `summary` snippet that writes how many rows are shown and held. */
  counted?: boolean;
  /** What the page keys the column by, where its field is not one of a kind. */
  key?: string;
};

export interface TablePage extends Omit<
  TableProps<Person>,
  "children" | "empty" | "rows" | "detail" | "actions"
> {
  rows: TableRows<Person>;
  columns: readonly ColumnSpec[];
  /** Classes of the box around the table. */
  box?: string;
  /** The table's name. `null` leaves it without one. */
  label?: string | null;
  /** An `empty` snippet of the page's own. */
  ownEmpty?: boolean;
  /** Something stands above the table in its box, and takes room there. */
  above?: boolean;
  /** `sort`, `page`, `pageSize` and `expanded` are passed as plain values, and not bound. */
  loose?: boolean;
  /** A `detail` snippet that writes the row's name, with a field to hold something. */
  detailed?: boolean;
  /** An `actions` snippet with a button of the page's own: beside the table's actions, or alone. */
  ownActions?: "beside" | "alone";
}

export const people: Person[] = [
  {
    id: 1,
    name: "Ada",
    city: "Aarhus",
    age: 36,
    note: "Writes the notes of the first engine, at length.",
  },
  { id: 2, name: "Bo", city: null, age: 2027 },
  { id: 3, name: "Cy", city: "Odense", age: 51 },
];

export function crowd(count: number): Person[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `Person ${String(index + 1)}`,
    city: "Vejle",
    age: 20 + index,
  }));
}

export type SortChanged = NonNullable<TablePage["onsortchange"]>;
export type PageChanged = NonNullable<TablePage["onpagechange"]>;
export type PageSizeChanged = NonNullable<TablePage["onpagesizechange"]>;
export type ExpandedChanged = NonNullable<TablePage["onexpandedchange"]>;
export type Deleted = NonNullable<TablePage["ondelete"]>;

/** Three columns to sort by, one of them under another name, and one that is no control. */
export const sortable: ColumnSpec[] = [
  { field: "name", label: "Name", rowHeader: true, sortable: true },
  { field: "city", label: "City", sortable: true },
  { field: "age", label: "Age", align: "end", sortable: true, sortField: "years" },
  { field: "note", label: "Note" },
];

export const plain: ColumnSpec[] = [
  { field: "name", label: "Name", rowHeader: true },
  { field: "city", label: "City" },
  { field: "age", label: "Age", align: "end" },
];

/** Wider together than any box of a test: two pins at the start, one at the end, one group. */
export const wide: ColumnSpec[] = [
  { field: "name", label: "Name", pin: "start", width: "6rem" },
  { field: "id", label: "Id", pin: "start", width: "4rem" },
  { field: "city", label: "City", width: "12rem", group: "Place" },
  { field: "note", label: "Note", width: "20rem", group: "Place" },
  { field: "extra", label: "Extra", width: "20rem", accessor: () => "more" },
  { field: "age", label: "Age", pin: "end", width: "5rem", align: "end" },
];
