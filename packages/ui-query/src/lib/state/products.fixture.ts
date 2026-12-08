import {
  defineQuery,
  describeQuery,
  field,
  nullable,
  numberOperators,
  scalar,
  type QueryMetadata,
} from "@privaty/query";
import { expect, vi, type MockInstance } from "vitest";
import { QueryStateCore } from "./query-state.svelte.js";
import type {
  AnyQueryStateOptions,
  QueryChangeReason,
  QueryPreset,
  QuerySelectPreset,
  QueryTogglePreset,
} from "./types.js";

/** What can be asked of the products of a small shop. */
export const productQuery = defineQuery(
  {
    name: field({ kind: "string" }),
    price: field({ kind: "number", operators: [...numberOperators, ...nullable] }),
    category: field({
      kind: "string",
      allowedValues: ["cheese", "wine", "bread"],
      operators: scalar,
      sortable: false,
    }),
    addedOn: field({ kind: "date" }),
    organic: field({ kind: "boolean" }),
    archived: field({ kind: "boolean" }),
  },
  { defaultLimit: 25 },
);

export type ProductFields = (typeof productQuery)["fields"];

/** The same as a front end is sent it that does not share the server's code. */
export const productMetadata = JSON.parse(
  JSON.stringify(describeQuery(productQuery)),
) as QueryMetadata;

export const organic: QueryTogglePreset<ProductFields> = {
  key: "organic",
  label: "Organic",
  on: { organic: { eq: true } },
};

/** Off is what filters: a view starts without the archived products. */
export const archived: QueryTogglePreset<ProductFields> = {
  key: "archived",
  label: "Show archived",
  off: { archived: { eq: false } },
};

export const kind: QuerySelectPreset<ProductFields> = {
  type: "select",
  key: "kind",
  label: "Kind",
  options: [
    { value: "all", label: "Everything" },
    { value: "wine", where: { category: { eq: "wine" } } },
    { value: "food", where: { category: { in: ["cheese", "bread"] } } },
  ],
};

export const presets: QueryPreset<ProductFields>[] = [organic, archived, kind];

export type Change = [reason: QueryChangeReason, text: string];

export interface Made {
  state: QueryStateCore;
  /** Every change the state reported, with its reason and the value's text. */
  changes: Change[];
}

/** A state of the products, or of the options a test gives, with what it reports. */
export function made(options: Partial<AnyQueryStateOptions> = {}): Made {
  const changes: Change[] = [];
  const state = new QueryStateCore({
    definition: productQuery,
    onchange: (value, { reason }) => {
      changes.push([reason, JSON.stringify(value)]);
    },
    ...options,
  });
  return { state, changes };
}

function silence(): void {
  // What is warned of is asked of the spy.
}

/** Catches what is said to the developer. */
export function warnings(): MockInstance<typeof console.warn> {
  return vi.spyOn(console, "warn").mockImplementation(silence);
}

/** Expects one warning, that says this. */
export function said(spy: MockInstance<typeof console.warn>, pattern: RegExp): void {
  expect(spy.mock.calls.map((call) => String(call.at(0)))).toEqual([
    expect.stringMatching(pattern),
  ]);
}
