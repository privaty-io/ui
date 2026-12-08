import {
  dateOperators,
  defineQuery,
  describeQuery,
  field,
  nullable,
  numberOperators,
  scalar,
} from "@privaty/query";
import type { QuerySelectPreset, QueryTogglePreset } from "@privaty/ui-query";

// The rows of the filter bar's page. Fixed, so that a server and a browser write the same.

export interface Order {
  id: number;
  customer: string;
  status: "open" | "shipped" | "cancelled";
  total: number;
  placedOn: string;
  shippedOn: string | null;
  paid: boolean;
}

const customers = [
  "Nordlys Papir",
  "Bakkely Mejeri",
  "Fjordens Kaffe",
  "Klitgaard Salt",
  "Sundby Glasværk",
  "Engholm Uld",
  "Tved Keramik",
  "Rosenlund Blomster",
];
const statuses = ["open", "shipped", "shipped", "cancelled"] as const;

function day(offset: number): string {
  return new Date(Date.UTC(2026, 8, 1 + offset)).toISOString().slice(0, 10);
}

export const orders: Order[] = Array.from({ length: 24 }, (_, index) => {
  const status = statuses[index % statuses.length] ?? "open";
  return {
    id: 1001 + index,
    customer: customers[index % customers.length] ?? "",
    status,
    total: 120 + ((index * 137) % 1900) + (index % 4 === 0 ? 0.5 : 0),
    placedOn: day(index * 4),
    shippedOn: status === "shipped" ? day(index * 4 + 2) : null,
    paid: index % 3 !== 0,
  };
});

// One field for each control the editor has: text, a closed set, a number, a date, a date
// that may be missing, and a yes or no.
export const orderQuery = defineQuery(
  {
    customer: field({ kind: "string" }),
    status: field({
      kind: "string",
      allowedValues: ["open", "shipped", "cancelled"],
      operators: scalar,
    }),
    total: field({ kind: "number", operators: numberOperators }),
    placedOn: field({ kind: "date" }),
    shippedOn: field({ kind: "date", operators: [...dateOperators, ...nullable] }),
    paid: field({ kind: "boolean" }),
  },
  { defaultLimit: 6 },
);

export type OrderFields = (typeof orderQuery)["fields"];

/** The same as a front end is sent it that does not share the server's code. */
export const orderMetadata = structuredClone(describeQuery(orderQuery));

export const fieldLabels = {
  customer: "Customer",
  status: "Status",
  total: "Total",
  placedOn: "Placed",
  shippedOn: "Shipped",
  paid: "Paid",
};

export const unpaid: QueryTogglePreset<OrderFields> = {
  key: "unpaid",
  label: "Unpaid only",
  on: { paid: { eq: false } },
};

export const size: QuerySelectPreset<OrderFields> = {
  type: "select",
  key: "size",
  label: "Size",
  options: [
    { value: "all", label: "Any" },
    { value: "small", label: "Under 500", where: { total: { lt: 500 } } },
    { value: "large", label: "500 and over", where: { total: { gte: 500 } } },
  ],
};

const money = new Intl.NumberFormat("en", { style: "currency", currency: "DKK" });

export function asMoney(value: unknown): string {
  return typeof value === "number" ? money.format(value) : "";
}

/** The text of a value in a chip: a status with a capital, a total as money. */
export function formatValue(name: string, value: string | number | boolean): string | undefined {
  if (name === "total") return asMoney(value);
  if (name === "status" && typeof value === "string") {
    return value.slice(0, 1).toUpperCase() + value.slice(1);
  }
  return undefined;
}
