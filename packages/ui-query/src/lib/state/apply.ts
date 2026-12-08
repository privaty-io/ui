import { arrayQuery, type ArrayQueryOptions } from "@privaty/query/array";
import { warn } from "../internal/warn.js";
import type { QueryStateCore } from "./query-state.svelte.js";
import type { QueryResult } from "./types.js";

/**
 * The rows a state asks for, of rows held in the browser. It filters and orders with the
 * engine's array converter and slices by what the value itself says: the converter's own
 * `apply` gives a value without a limit the definition's default, and a view that is not paged
 * shows every row that matches.
 */
export function applyQuery<Row>(
  state: QueryStateCore,
  rows: readonly Row[],
  accessors?: Record<string, (row: Row) => unknown>,
  options?: ArrayQueryOptions,
): QueryResult<Row> {
  const { value, setup } = state;
  try {
    // A search box that finds no "Apple" for "apple" reads as broken.
    const caseInsensitive = options?.caseInsensitive ?? setup.searchFields;
    const converter = arrayQuery<Row>(setup.definition, accessors, { ...options, caseInsensitive });
    const matched = rows.filter(converter.matches(value)).toSorted(converter.compare(value));
    const start = value.offset ?? 0;
    const end = value.limit === undefined ? undefined : start + value.limit;
    return { rows: matched.slice(start, end), total: matched.length };
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    warn("QueryState", `apply(): the rows are left as they are. ${why}`);
    return { rows: [...rows], total: rows.length };
  }
}
