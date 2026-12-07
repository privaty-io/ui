// The pages of a table. Counted from 1 throughout, as core's `Pagination` counts them.

const whole = (value: number | undefined, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) ? Math.max(1, Math.round(value)) : fallback;

/** Rows per page where none are given, as on core's `Pagination`. */
export const usualPageSize = 25;

/** Rows per page: a whole number of at least one. */
export function sizeOf(pageSize?: number): number {
  return whole(pageSize, usualPageSize);
}

/** How many pages the rows fill. Never less than one. */
export function pageCountOf(total: number | undefined, pageSize: number): number {
  return Math.max(1, Math.ceil(Math.max(0, total ?? 0) / pageSize));
}

/** The page that is shown for the one that was asked for: a whole number there is a page for. */
export function pageWithin(page: number | undefined, count: number): number {
  return Math.min(whole(page, 1), count);
}

/** The rows of one page. */
export function pageOf<Row>(rows: readonly Row[], page: number, pageSize: number): readonly Row[] {
  return rows.slice((page - 1) * pageSize, page * pageSize);
}

/**
 * The page after a change of page size: the one that holds the first row that was shown. This
 * is the rule of core's `Pagination`, which is what the user changes the size with.
 */
export function pageForSize(page: number, from: number, to: number): number {
  return Math.floor(((page - 1) * from) / to) + 1;
}

/** Which rows are on screen, counted from 1, where there are any. */
export function rangeOf(
  page: number,
  pageSize: number,
  shown: number,
): { from: number; to: number } | undefined {
  if (shown === 0) return undefined;
  const from = (page - 1) * pageSize + 1;
  return { from, to: from + shown - 1 };
}
