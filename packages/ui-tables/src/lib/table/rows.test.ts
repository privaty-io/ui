import { describe, expect, it, vi } from "vitest";
import { idOf, isSource, keyed, propertyOf, textOf, type KeyProblem } from "./rows.js";

describe("the rows a table is given", () => {
  it("are an array or a source of one", () => {
    expect(isSource([{ id: 1 }])).toBe(false);
    expect(isSource({ current: undefined, loading: true })).toBe(true);
  });

  it("have their id as their key, where it is a text or a number", () => {
    expect([idOf({ id: 7 }), idOf({ id: "a" }), idOf({ id: null }), idOf({}), idOf("row")]).toEqual(
      [7, "a", undefined, undefined, undefined],
    );
  });
});

describe("the keys of rows", () => {
  it("come from `rowKey`, and tell a text from a number that reads alike", () => {
    const rows = keyed([{ code: "1" }, { code: 1 }], (row) => row.code);
    expect(rows.map((entry) => [entry.key, entry.name])).toEqual([
      ["1", "string:1"],
      [1, "number:1"],
    ]);
  });

  it("leave a row without a key and one with a key twice in the table, and say so once each", () => {
    const complain = vi.fn<(problem: KeyProblem, row: unknown) => void>();
    const rows = [{ id: 1 }, {}, { id: 1 }, {}, { id: 1 }];
    const kept = keyed(rows, undefined, complain);
    expect(kept.map((entry) => entry.name)).toEqual([
      "number:1",
      "place:1",
      "place:2",
      "place:3",
      "place:4",
    ]);
    expect(kept.map((entry) => entry.key)).toEqual([1, undefined, undefined, undefined, undefined]);
    expect(complain.mock.calls).toEqual([
      ["missing", rows[1]],
      ["duplicate", rows[2]],
    ]);
  });
});

describe("what a cell shows", () => {
  it("is nothing for no value, and a number as it is written", () => {
    const values = [null, undefined, "", 2027, 1234567.5, false, new Date(0)];
    expect(values.map((value) => textOf(value))).toEqual([
      "",
      "",
      "",
      "2027",
      "1234567.5",
      "false",
      String(new Date(0)),
    ]);
  });

  it("is the row's property of the column's name", () => {
    expect(propertyOf({ city: "Aarhus" }, "city")).toBe("Aarhus");
    expect(propertyOf({ city: "Aarhus" }, "name")).toBeUndefined();
    expect(propertyOf(null, "city")).toBeUndefined();
  });
});
