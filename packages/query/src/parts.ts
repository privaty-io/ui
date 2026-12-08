import type { QueryMetadata } from "./metadata.js";
import type { AnyQueryInput } from "./query.js";

// The query with some of its parts replaced: only the parts that are there, in one order of
// members whatever the order of the changes. Nothing is ever present with an empty value.
function made<Q extends AnyQueryInput>(from: Q | undefined, changed: AnyQueryInput): Q {
  const parts: AnyQueryInput = { ...from, ...changed };
  const query: AnyQueryInput = {};
  if (parts.where !== undefined) query.where = parts.where;
  if (parts.orderBy !== undefined && parts.orderBy.length > 0) query.orderBy = parts.orderBy;
  if (parts.limit !== undefined) query.limit = parts.limit;
  if (parts.offset !== undefined && parts.offset !== 0) query.offset = parts.offset;
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the parts are the caller's own query with one of them replaced by a value of its type
  return query as Q;
}

/** The query with another filter. Goes back to the first page; the rest is kept. */
export function withWhere<Q extends AnyQueryInput>(
  query: Q | undefined,
  where: Q["where"] | undefined,
): Q {
  return made(query, { where, offset: undefined });
}

/** The query with another order. Goes back to the first page; the rest is kept. */
export function withOrderBy<Q extends AnyQueryInput>(
  query: Q | undefined,
  orderBy: Q["orderBy"] | undefined,
): Q {
  return made(query, { orderBy, offset: undefined });
}

/** The query at another page, counted from 1. An out-of-range page is left to validation. */
export function withPage<Q extends AnyQueryInput>(
  query: Q | undefined,
  page: { page: number; pageSize: number },
): Q {
  return made(query, { limit: page.pageSize, offset: (page.page - 1) * page.pageSize });
}

/** The page a query asks for, counted from 1, with the definition's default page size. */
export function pageOf(
  query: AnyQueryInput | undefined,
  source: QueryMetadata,
): { page: number; pageSize: number } {
  const pageSize = query?.limit ?? source.limits.defaultLimit;
  return { page: Math.floor((query?.offset ?? 0) / pageSize) + 1, pageSize };
}
