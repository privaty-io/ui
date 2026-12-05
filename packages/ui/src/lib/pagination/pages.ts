// Which pages a pagination shows, and what a page is when the size of one changes. Counted
// from 1 throughout.

/** A page, or the gap that stands for the pages left out after the first or before the last. */
export type PageSlot = number | "start" | "end";

const whole = (value: number | null | undefined, fallback: number, least: number): number =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.max(least, Math.round(value))
    : fallback;

/** Rows per page: a whole number of at least one, and 25 where none is given. */
export function rowsPerPage(pageSize: number | undefined): number {
  return whole(pageSize, 25, 1);
}

/** How many pages there are: as given, or as many as the rows fill. Never less than one. */
export function countPages(
  pageCount: number | undefined,
  total: number | undefined,
  pageSize: number,
): number {
  if (typeof pageCount === "number" && Number.isFinite(pageCount)) return whole(pageCount, 1, 1);
  if (typeof total !== "number" || !Number.isFinite(total)) return 1;
  return Math.max(1, Math.ceil(Math.max(0, total) / whole(pageSize, 1, 1)));
}

/** The page to show for what was given: a whole number that there is a page for. */
export function pageWithin(page: number | undefined, count: number): number {
  return Math.min(whole(page, 1, 1), count);
}

const run = (from: number, to: number): number[] =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index);

/**
 * What stands in the row: the first and last `boundaries` pages, the current one with
 * `siblings` on each side, and a gap for a run that is left out. There are as many slots
 * wherever the current page is, so the controls do not move under a pointer that pages on,
 * and a gap never stands for one page alone.
 */
export function pageSlots(
  page: number,
  count: number,
  siblings: number | undefined,
  boundaries: number | undefined,
): PageSlot[] {
  const beside = whole(siblings, 1, 0);
  const edge = whole(boundaries, 1, 0);
  const slots = 2 * edge + 2 * beside + 3;
  if (count <= slots) return run(1, count);
  // The pages at one end, with the ones that fill the place of the gap there.
  const near = slots - edge - 1;
  if (page <= edge + beside + 2) return [...run(1, near), "end", ...run(count - edge + 1, count)];
  if (page >= count - edge - beside - 1) {
    return [...run(1, edge), "start", ...run(count - near + 1, count)];
  }
  return [
    ...run(1, edge),
    "start",
    ...run(page - beside, page + beside),
    "end",
    ...run(count - edge + 1, count),
  ];
}

/** The page that holds the first row of `page` once a page holds `to` rows and not `from`. */
export function pageForSize(page: number, from: number, to: number): number {
  return Math.floor(((page - 1) * from) / Math.max(1, to)) + 1;
}

/** The sizes to choose from, with the one in use among them, in order. */
export function sizeChoices(options: readonly number[], pageSize: number): number[] {
  return [...new Set([...options, pageSize])].toSorted((a, b) => a - b);
}
