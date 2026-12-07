import type { TableEditorValues } from "@privaty/ui-tables";
import type { StandardSchemaV1 } from "@standard-schema/spec";
import type { Supplier } from "./data.js";

// What the editors of the table's page send, read into what its rows are made of. The values
// of an editor are a record of unknowns, because the columns are written in markup: the page
// narrows them where it hands them on.

export const statusNames = ["active", "paused", "new"] as const;
/** As plain strings, for a control whose value the form holds as one. */
export const statusOptions: string[] = [...statusNames];

type Edited = Pick<Supplier, "name" | "city" | "status" | "orders">;

export function supplierOf(values: TableEditorValues): Edited {
  const { name, city, status, orders } = values;
  return {
    name: typeof name === "string" ? name : "",
    city: typeof city === "string" ? city : "",
    status: statusNames.find((known) => known === status) ?? "new",
    orders: typeof orders === "number" ? orders : 0,
  };
}

/** The months an editor of the budget sent: a list of entries, each with the key of its column. */
export function monthsOf(values: TableEditorValues): Record<string, number> {
  const entries: unknown[] = Array.isArray(values.months) ? values.months : [];
  const months: Record<string, number> = {};
  for (const entry of entries) {
    if (typeof entry !== "object" || entry === null || !("key" in entry)) continue;
    const amount = "value" in entry ? entry.value : 0;
    if (typeof entry.key === "string") months[entry.key] = typeof amount === "number" ? amount : 0;
  }
  return months;
}

function isRecord(value: unknown): value is TableEditorValues {
  return typeof value === "object" && value !== null;
}

/** A supplier has a name, and no fewer orders than none. */
export const supplierRules: StandardSchemaV1<TableEditorValues> = {
  "~standard": {
    version: 1,
    vendor: "playground",
    validate(value) {
      if (!isRecord(value)) return { issues: [{ message: "There is nothing to save" }] };
      const { name, orders } = supplierOf(value);
      const issues = [
        ...(name.trim() === "" ? [{ message: "A supplier needs a name", path: ["name"] }] : []),
        ...(orders < 0 ? [{ message: "No fewer than none", path: ["orders"] }] : []),
      ];
      return issues.length > 0 ? { issues } : { value };
    },
  },
};
