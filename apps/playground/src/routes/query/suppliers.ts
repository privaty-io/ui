import { defineQuery, field, numberOperators, scalar } from "@privaty/query";
import { arrayQuery } from "@privaty/query/array";
import type { QuerySelectPreset, QueryTogglePreset } from "@privaty/ui-query";
import { suppliers, type Supplier } from "../table/data.js";

// What can be asked of the playground's suppliers. A status cannot be ordered by: the header
// of that column is no control, because the page asks the state before it says `sortable`.
export const supplierQuery = defineQuery(
  {
    name: field({ kind: "string" }),
    city: field({ kind: "string" }),
    status: field({
      kind: "string",
      allowedValues: ["active", "paused", "new"],
      operators: scalar,
      sortable: false,
    }),
    orders: field({ kind: "number", operators: numberOperators }),
    revenue: field({ kind: "number", operators: numberOperators }),
  },
  { defaultLimit: 5 },
);

export type SupplierFields = (typeof supplierQuery)["fields"];

export const active: QueryTogglePreset<SupplierFields> = {
  key: "active",
  label: "Active only",
  on: { status: { eq: "active" } },
};

export const size: QuerySelectPreset<SupplierFields> = {
  type: "select",
  key: "size",
  label: "Orders",
  options: [
    { value: "all", label: "Any number" },
    { value: "few", label: "Under 30", where: { orders: { lt: 30 } } },
    { value: "many", label: "30 and over", where: { orders: { gte: 30 } } },
  ],
};

// The view of the table whose rows a load function fetches. The load function and the page's
// state read the same options: what the server fetches for is what the table then shows.
export const fetched = {
  definition: supplierQuery,
  pageSize: 5,
  searchFields: ["name"],
  initialValue: { orderBy: [{ field: "revenue", direction: "desc" }] },
} as const;

/** The search parameter that table's view is kept in. */
export const fetchedParam = "api";

export interface Answer {
  rows: Supplier[];
  total: number;
}

const converter = arrayQuery<Supplier>(supplierQuery, undefined, { caseInsensitive: true });

/** What an API would answer: the engine's converter over every supplier, as a server has it. */
export function answerTo(query: Parameters<typeof converter.apply>[1], held = suppliers): Answer {
  return converter.apply(held, query);
}

export { suppliers, type Supplier };
