import { describe, expect, it } from "vitest";
import {
  countPages,
  pageForSize,
  pageSlots,
  pageWithin,
  rowsPerPage,
  sizeChoices,
  type PageSlot,
} from "./pages.js";

const row = (slots: PageSlot[]): string =>
  slots.map((slot) => (typeof slot === "number" ? String(slot) : "...")).join(" ");

const shown = (page: number, count: number, siblings?: number, boundaries?: number): string =>
  row(pageSlots(page, count, siblings, boundaries));

// How many pages each gap of a row stands for.
function gaps(slots: PageSlot[], count: number): number[] {
  const pages = slots.filter((slot) => typeof slot === "number");
  const edges = [0, ...pages, count + 1];
  return edges
    .slice(1)
    .map((page, index) => page - (edges.at(index) ?? 0) - 1)
    .filter((left) => left > 0);
}

describe("the pages a pagination shows", () => {
  it.for([
    [1, "1 2 3 4 5 ... 20"],
    [4, "1 2 3 4 5 ... 20"],
    [5, "1 ... 4 5 6 ... 20"],
    [10, "1 ... 9 10 11 ... 20"],
    [16, "1 ... 15 16 17 ... 20"],
    [17, "1 ... 16 17 18 19 20"],
    [20, "1 ... 16 17 18 19 20"],
  ] as const)("of 20 on page %i", ([page, expected]) => {
    expect(shown(page, 20)).toBe(expected);
  });

  it("shows every page when there are no more than there are slots", () => {
    expect([shown(3, 7), shown(1, 1), shown(2, 5), shown(8, 8)]).toEqual([
      "1 2 3 4 5 6 7",
      "1",
      "1 2 3 4 5",
      "1 ... 4 5 6 7 8",
    ]);
  });

  it("takes more numbers beside the current page and at the ends, or none at the ends", () => {
    expect([shown(9, 40, 2, 2), shown(1, 40, 2, 2), shown(10, 20, 1, 0), shown(2, 20, 0)]).toEqual([
      "1 2 ... 7 8 9 10 11 ... 39 40",
      "1 2 3 4 5 6 7 8 ... 39 40",
      "... 9 10 11 ...",
      "1 2 3 ... 20",
    ]);
  });
});

describe("the slots of a pagination", () => {
  it.for([
    [20, 1, 1],
    [8, 1, 1],
    [40, 2, 2],
    [12, 0, 1],
    [30, 1, 0],
    [9, 3, 1],
  ] as const)(
    "has as many slots on every page of %i, and no gap for one page alone",
    ([count, siblings, boundaries]) => {
      const rows = Array.from({ length: count }, (_, index) =>
        pageSlots(index + 1, count, siblings, boundaries),
      );
      const slots = Math.min(count, 2 * boundaries + 2 * siblings + 3);
      expect(rows.map((slotsOf) => slotsOf.length)).toEqual(rows.map(() => slots));
      expect(rows.flatMap((slotsOf) => gaps(slotsOf, count)).filter((left) => left < 2)).toEqual(
        [],
      );
      expect(rows.every((slotsOf, index) => slotsOf.includes(index + 1))).toBe(true);
    },
  );
});

describe("the numbers a pagination is given", () => {
  const nothing: number | undefined = undefined;

  it("counts the pages from a count or from the rows, and never fewer than one", () => {
    expect([
      countPages(12, undefined, 25),
      countPages(undefined, 300, 25),
      countPages(undefined, 301, 25),
      countPages(12, 9999, 25),
      countPages(0, undefined, 25),
      countPages(undefined, 0, 25),
      countPages(undefined, undefined, 25),
      countPages(2.6, undefined, 25),
      countPages(-4, undefined, 25),
      countPages(Number.NaN, 50, 25),
    ]).toEqual([12, 12, 13, 12, 1, 1, 1, 3, 1, 2]);
  });

  it("shows the nearest page there is, as a whole number", () => {
    expect([
      pageWithin(nothing, 9),
      pageWithin(99, 9),
      pageWithin(0, 9),
      pageWithin(-3, 9),
      pageWithin(2.4, 9),
      pageWithin(Number.NaN, 9),
    ]).toEqual([1, 9, 1, 1, 2, 1]);
    expect([rowsPerPage(nothing), rowsPerPage(0), rowsPerPage(49.6)]).toEqual([25, 1, 50]);
  });

  it("keeps the first row of a page on screen when the size of a page changes", () => {
    // Page 3 of 25 starts at row 51: that row is on page 2 of 50, and on page 6 of 10.
    expect([pageForSize(3, 25, 50), pageForSize(3, 25, 10), pageForSize(1, 25, 100)]).toEqual([
      2, 6, 1,
    ]);
  });

  it("offers the size in use among the choices, in order", () => {
    expect([sizeChoices([25, 50, 100], 40), sizeChoices([50, 10, 25], 25)]).toEqual([
      [25, 40, 50, 100],
      [10, 25, 50],
    ]);
  });
});
