import { describe, expect, expectTypeOf, it } from "vitest";
import type { TableRowOf, TableRowsSource } from "../data/types.js";
import { fakeRowsSource } from "../testing.js";

interface Row {
  id: number;
}

describe("a fake rows source", () => {
  it("has its first load on its way when it is given no rows", () => {
    const source = fakeRowsSource<Row>();
    expect([source.current, source.loading]).toEqual([undefined, true]);
    source.finish([{ id: 1 }]);
    expect([source.current, source.loading]).toEqual([[{ id: 1 }], false]);
  });

  it("keeps its rows through a load, until the load brings others", () => {
    const source = fakeRowsSource([{ id: 1 }]);
    expect(source.loading).toBe(false);
    source.start();
    expect([source.current, source.loading]).toEqual([[{ id: 1 }], true]);
    source.finish();
    expect([source.current, source.loading]).toEqual([[{ id: 1 }], false]);
    source.start();
    source.finish([]);
    expect(source.current).toEqual([]);
    source.set(undefined);
    expect(source.current).toBeUndefined();
  });

  it("is a rows source, and says what its rows are", () => {
    const source = fakeRowsSource([{ id: 1 }]);
    expect(Object.keys(source).toSorted()).toEqual([
      "current",
      "finish",
      "loading",
      "set",
      "start",
    ]);
    expectTypeOf(source).toExtend<TableRowsSource<Row>>();
    expectTypeOf<TableRowOf<typeof source>>().toEqualTypeOf<Row>();
    expectTypeOf<TableRowOf<readonly Row[]>>().toEqualTypeOf<Row>();
    expectTypeOf<TableRowOf<Row[]>>().toEqualTypeOf<Row>();
  });
});
