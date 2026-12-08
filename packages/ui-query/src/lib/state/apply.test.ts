import { arrayQuery } from "@privaty/query/array";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  made,
  namesOf,
  productMetadata,
  productQuery,
  products,
  said,
  warnings,
} from "./products.fixture.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("a query applied to rows held in the browser", () => {
  it("gives the rows and the total the engine's converter gives, for a value with a limit", () => {
    const { state } = made({ pageSize: 5, searchFields: ["name"] });
    state.addCondition({ field: "category", operator: "in", value: ["cheese", "wine"] });
    state.orderBy = [{ field: "price", direction: "desc" }, { field: "name" }];
    state.page = 2;
    const result = state.apply(products);
    expect(result).toEqual(arrayQuery(productQuery).apply(products, state.value));
    // The product without a price leads a descending order, on the page before.
    expect([namesOf(result.rows), result.total]).toEqual([["Brie", "Camembert", "Feta"], 8]);
  });

  it("gives every row that matches where the view is not paged", () => {
    const { state } = made({ paginated: false });
    expect(state.apply(products).rows).toHaveLength(12);
    state.addCondition({ field: "category", operator: "eq", value: "bread" });
    expect(state.apply(products)).toEqual({
      rows: products.filter((row) => row.category === "bread"),
      total: 4,
    });
  });

  it("searches without regard to case, unless it is told to match exactly", () => {
    const { state } = made({ searchFields: ["name"], paginated: false });
    state.searchText = "BRI";
    expect(namesOf(state.apply(products).rows)).toEqual(["Brie", "brioche"]);
    state.searchText = "bri";
    const exact = state.apply(products, undefined, { caseInsensitive: false });
    expect(namesOf(exact.rows)).toEqual(["brioche"]);
  });
});

describe("what a state hands the converter", () => {
  it("hands the converter the accessors and the options it is given", () => {
    const { state } = made({ paginated: false });
    state.orderBy = [{ field: "name" }];
    const byUnit = state.apply(products.slice(6, 9));
    const byLocale = state.apply(products.slice(6, 9), undefined, { locale: "en" });
    expect([namesOf(byUnit.rows), namesOf(byLocale.rows)]).toEqual([
      ["Gouda", "Merlot", "brioche"],
      ["brioche", "Gouda", "Merlot"],
    ]);
    state.set({ where: { price: { gte: 10 } } });
    const doubled = state.apply(products, { price: (row) => (row.price ?? 0) * 2 });
    expect([state.apply(products).total, doubled.total]).toEqual([3, 7]);
  });

  it("leaves the rows as they are, and says why, where the converter throws", () => {
    const spy = warnings();
    const { state } = made({ pageSize: 5 });
    state.addCondition({ field: "price", operator: "gt", value: 5 });
    const rows = [{ price: "seven" }, { price: 3 }];
    expect(state.apply(rows)).toEqual({ rows, total: 2 });
    said(spy, /apply\(\): the rows are left as they are\. arrayQuery/u);
  });

  it("does from metadata that came as data what it does from a definition", () => {
    const { state, changes } = made({ definition: productMetadata, searchFields: ["name"] });
    state.searchText = "BRI";
    state.table().onsortchange([{ field: "name", direction: "desc" }]);
    state.table().onpagesizechange(5);
    expect(namesOf(state.apply(products).rows)).toEqual(["brioche", "Brie"]);
    expect(changes.map(([reason]) => reason)).toEqual(["set", "sort", "page-size"]);
  });
});
