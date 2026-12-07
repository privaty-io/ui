import { describe, expect, it } from "vitest";
import { pageCountOf, pageForSize, pageOf, pageWithin, rangeOf, sizeOf } from "./paging.js";

describe("the pages of a table", () => {
  it("hold 25 rows where no size is given, and a whole number of at least one", () => {
    expect([sizeOf(), sizeOf(10), sizeOf(0), sizeOf(2.6), sizeOf(Number.NaN)]).toEqual([
      25, 10, 1, 3, 25,
    ]);
  });

  it("are as many as the rows fill, and never none", () => {
    expect([pageCountOf(0, 25), pageCountOf(25, 25), pageCountOf(26, 25)]).toEqual([1, 1, 2]);
    expect([pageCountOf(undefined, 25), pageCountOf(-3, 25)]).toEqual([1, 1]);
  });

  it("show a page there is one for", () => {
    expect([
      pageWithin(undefined, 4),
      pageWithin(0, 4),
      pageWithin(3, 4),
      pageWithin(9, 4),
    ]).toEqual([1, 1, 3, 4]);
  });

  it("slice the rows, and say which are on screen", () => {
    const rows = [1, 2, 3, 4, 5, 6, 7];
    expect([pageOf(rows, 1, 3), pageOf(rows, 3, 3), pageOf(rows, 4, 3)]).toEqual([
      [1, 2, 3],
      [7],
      [],
    ]);
    expect([rangeOf(1, 3, 3), rangeOf(3, 3, 1), rangeOf(4, 3, 0)]).toEqual([
      { from: 1, to: 3 },
      { from: 7, to: 7 },
      undefined,
    ]);
  });

  it("keep the first row on screen when the size of a page changes", () => {
    // Page 3 of 10 starts at row 21: page 1 of 25, page 5 of 5, page 2 of 20.
    expect([pageForSize(3, 10, 25), pageForSize(3, 10, 5), pageForSize(3, 10, 20)]).toEqual([
      1, 5, 2,
    ]);
    expect(pageForSize(1, 25, 10)).toBe(1);
  });
});
