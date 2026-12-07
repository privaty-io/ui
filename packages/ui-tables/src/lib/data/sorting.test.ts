import { describe, expect, it, vi } from "vitest";
import type { ColumnEntry } from "../column/entry.js";
import { ascending, directionOf, ordered, pressed } from "./sorting.js";

interface Item {
  id: number;
  name: string | null;
  size?: number;
  made?: Date;
}

function column(field: keyof Item, more: Partial<ColumnEntry<Item>> = {}): ColumnEntry<Item> {
  const entry = {
    field,
    sortField: undefined,
    compare: undefined,
    value: (row: Item) => row[field],
  };
  return { ...entry, ...more } as ColumnEntry<Item>;
}

const items: Item[] = [
  { id: 1, name: "bøg", size: 10, made: new Date(2026, 4, 1) },
  { id: 2, name: null },
  { id: 3, name: "Ask", size: 9, made: new Date(2025, 0, 1) },
  { id: 4, name: "eg", size: 100, made: new Date(2026, 0, 1) },
];
const columns = [column("name"), column("size", { sortField: "weight" }), column("made")];
const ids = (rows: readonly Item[]): number[] => rows.map((row) => row.id);
const sorted = (field: string, direction: "asc" | "desc"): number[] =>
  ids(ordered(items, [{ field, direction }], columns, "da"));

describe("a press on a header", () => {
  it("goes from ascending to descending to none", () => {
    const first = pressed([], "name");
    const second = pressed(first.sort, "name");
    const third = pressed(second.sort, "name");
    expect([first, second, third]).toEqual([
      { sort: [{ field: "name", direction: "asc" }], field: "name", direction: "asc" },
      { sort: [{ field: "name", direction: "desc" }], field: "name", direction: "desc" },
      { sort: [], field: "name", direction: null },
    ]);
  });

  it("starts another column at ascending, in place of every term there was", () => {
    const before = [
      { field: "name", direction: "desc" },
      { field: "made", direction: "asc" },
    ] as const;
    expect(pressed(before, "weight").sort).toEqual([{ field: "weight", direction: "asc" }]);
    expect(pressed(before, "made").sort).toEqual([{ field: "made", direction: "desc" }]);
    expect([directionOf(before, "made"), directionOf(before, "weight")]).toEqual([
      "asc",
      undefined,
    ]);
  });
});

describe("the rows of a table that sorts them", () => {
  it("are ordered as text in the locale, as numbers and as dates", () => {
    expect([sorted("name", "asc"), sorted("weight", "asc"), sorted("made", "asc")]).toEqual([
      [3, 1, 4, 2],
      [3, 1, 4, 2],
      [3, 4, 1, 2],
    ]);
  });

  it("have the empty values last ascending and first descending", () => {
    expect([sorted("name", "desc"), sorted("weight", "desc")]).toEqual([
      [2, 4, 1, 3],
      [2, 4, 1, 3],
    ]);
    const collator = new Intl.Collator("en");
    expect([ascending(null, undefined, collator), ascending(1, null, collator)]).toEqual([0, -1]);
  });

  it("are ordered by a column's own comparison where it has one", () => {
    const longest = column("name", {
      compare: (a, b) => (a.name?.length ?? 0) - (b.name?.length ?? 0),
    });
    const by = (direction: "asc" | "desc"): number[] =>
      ids(ordered(items, [{ field: "name", direction }], [longest], "da"));
    expect([by("asc"), by("desc")]).toEqual([
      [2, 4, 1, 3],
      [1, 3, 4, 2],
    ]);
  });
});

describe("what sorting leaves alone", () => {
  it("are a new list, and the rows given stay as they were", () => {
    const before = ids(items);
    const after = ordered(items, [{ field: "weight", direction: "desc" }], columns, "da");
    expect(after).not.toBe(items);
    expect(ids(items)).toEqual(before);
    expect(ordered(items, [], columns, "da")).toBe(items);
  });

  it("go by every term in turn, and leave out one that no column answers to", () => {
    const pairs: Item[] = [
      { id: 1, name: "a", size: 2 },
      { id: 2, name: "b", size: 1 },
      { id: 3, name: "a", size: 1 },
    ];
    const unknown = vi.fn<(field: string) => void>();
    const sort = [
      { field: "gone", direction: "asc" },
      { field: "name", direction: "desc" },
      { field: "weight", direction: "asc" },
    ] as const;
    expect(ids(ordered(pairs, sort, columns, "da", unknown))).toEqual([2, 3, 1]);
    expect(unknown.mock.calls).toEqual([["gone"]]);
  });
});
