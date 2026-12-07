import type { Key } from "@privaty/ui";

/** Rows that arrive later and can be reloaded. Any object with these two reactive members is one. */
export interface TableRowsSource<Row> {
  /** `undefined` or `null` until the first load has finished. */
  readonly current: readonly Row[] | null | undefined;
  /** True during the first load and during every reload. */
  readonly loading: boolean;
}

/** What a table shows: the rows themselves, or a source of them. */
export type TableRows<Row> = readonly Row[] | TableRowsSource<Row>;

/** The row type of whatever `rows` accepts: `type Product = TableRowOf<typeof products>`. */
export type TableRowOf<Rows> = Rows extends readonly (infer Row)[]
  ? Row
  : Rows extends TableRowsSource<infer Row>
    ? Row
    : never;

export type TableSortDirection = "asc" | "desc";

/** One column the rows are ordered by. */
export interface TableSortTerm {
  /** The column's `sortField`, else its `field`. */
  field: string;
  direction: TableSortDirection;
}

/** Who sorts and pages: the table, or whoever gives it its rows. */
export type TableProcessing = "internal" | "external";

/** Why the table wrote `page`. A `"correction"` is the one write no press caused. */
export type TablePageChangeReason = "page" | "page-size" | "sort" | "correction";

export interface TableSortChangeDetail {
  /** The sort field of the header that was pressed. */
  field: string;
  /** `null` where the press took the order away. */
  direction: TableSortDirection | null;
}

export interface TablePageChangeDetail {
  reason: TablePageChangeReason;
}

/** The second argument of `onpagesizechange`. It holds nothing yet. */
export type TablePageSizeChangeDetail = Record<string, never>;

export interface TableExpandedChangeDetail {
  /** The key of the row whose toggle was pressed. */
  key: Key;
  /** Whether its detail is open now. */
  expanded: boolean;
}
