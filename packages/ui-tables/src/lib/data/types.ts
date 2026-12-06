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
