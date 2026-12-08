import { createSubscriber } from "svelte/reactivity";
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
  QueryUrlBinding,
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

export interface Product {
  id: number;
  name: string;
  price: number | null;
  category: "cheese" | "wine" | "bread";
  addedOn: string;
  organic: boolean;
  archived: boolean;
}

function product(id: number, name: string, price: number | null, category: Product["category"]) {
  const addedOn = `2026-${String((id % 12) + 1).padStart(2, "0")}-01`;
  return { id, name, price, category, addedOn, organic: id % 2 === 0, archived: id % 5 === 0 };
}

/** Twelve products: enough for three pages of five. */
export const products: Product[] = [
  product(1, "Brie", 7, "cheese"),
  product(2, "Camembert", 6, "cheese"),
  product(3, "Riesling", 12, "wine"),
  product(4, "Baguette", 2, "bread"),
  product(5, "Comté", 14, "cheese"),
  product(6, "Rye", 4, "bread"),
  product(7, "Merlot", 9, "wine"),
  product(8, "brioche", 3, "bread"),
  product(9, "Gouda", null, "cheese"),
  product(10, "Chablis", 18, "wine"),
  product(11, "Feta", 5, "cheese"),
  product(12, "Ciabatta", 3, "bread"),
];

export const namesOf = (rows: readonly Product[]): string[] => rows.map((row) => row.name);

export interface Bar {
  binding: QueryUrlBinding;
  /** What the state wrote, each with its options. */
  written: [string, { replace?: boolean } | undefined][];
  /** The address says `text` now: the user went somewhere, or a write of the state arrived. */
  go: (text: string | null) => void;
  text: () => string | null;
}

/**
 * An address bar a test steers, reactive for a component. `keeps: false` holds back what is
 * written, as a navigation that is on its way or fails: the test says with `go` what arrives.
 */
export function bar(start: string | null = null, keeps = true): Bar {
  let held = start;
  let changed: (() => void) | undefined;
  const subscribe = createSubscriber((update) => {
    changed = update;
    return () => {
      changed = undefined;
    };
  });
  const go = (text: string | null): void => {
    held = text === "" ? null : text;
    changed?.();
  };
  const written: Bar["written"] = [];
  const binding: QueryUrlBinding = {
    read: () => {
      subscribe();
      return held;
    },
    write: (text, options) => {
      written.push([text, options]);
      if (keeps) go(text);
    },
  };
  return { binding, written, go, text: () => held };
}
