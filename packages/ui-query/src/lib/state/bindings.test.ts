import type { PaginationProps, SearchInputProps } from "@privaty/ui";
import type { TableProps } from "@privaty/ui-tables";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { made, said, warnings, type Product } from "./products.fixture.js";
import type { QueryPaginationProps, QuerySearchProps, QueryTableProps } from "./types.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("what a state hands a table", () => {
  it("fits the props of a table, a pagination control and a search field", () => {
    // `Pick` refuses a key the component does not have, and the rest holds each type to its prop.
    type Table = Pick<TableProps<Product>, keyof QueryTableProps>;
    type Pages = Pick<PaginationProps, keyof QueryPaginationProps>;
    type Search = Pick<SearchInputProps, keyof QuerySearchProps>;
    expectTypeOf<QueryTableProps>().toExtend<Table>();
    expectTypeOf<QueryPaginationProps>().toExtend<Pages>();
    expectTypeOf<QuerySearchProps>().toExtend<Search>();
    expect(Object.keys(made().state.table())).toContain("processing");
  });

  it("is the order, the page and what the page knows of its rows", () => {
    const { state } = made({
      initialValue: { orderBy: [{ field: "price", direction: "desc" }, { field: "name" }] },
      pageSize: 10,
      pageSizeOptions: [10, 50, 100, 500],
    });
    state.page = 2;
    const { onsortchange, onpagechange, onpagesizechange, ...values } = state.table({
      total: 31,
      loading: true,
    });
    expect(values).toEqual({
      processing: "external",
      sort: [
        { field: "price", direction: "desc" },
        { field: "name", direction: "asc" },
      ],
      paginated: true,
      page: 2,
      pageSize: 10,
      pageSizeOptions: [10, 50, 100],
      total: 31,
      loading: true,
      filtered: false,
    });
    expect([onsortchange, onpagechange, onpagesizechange].map((given) => typeof given)).toEqual(
      Array.from({ length: 3 }, () => "function"),
    );
  });

  it("is the same order and the same callbacks from one read to the next", () => {
    const { state } = made({ initialValue: { orderBy: [{ field: "name" }] } });
    const [first, second] = [state.table(), state.table({ total: 3 })];
    expect(second.sort).toBe(first.sort);
    expect(second.onsortchange).toBe(first.onsortchange);
    expect(made().state.table().sort).toBe(made().state.table().sort);
  });
});

describe("what a table reports to a state", () => {
  it("takes what the table reports, each with its reason", () => {
    const { state, changes } = made({ pageSize: 10 });
    const table = state.table();
    table.onpagechange(4, { reason: "page" });
    table.onsortchange([{ field: "price", direction: "desc" }]);
    // A table returns to its first page by itself, and says so.
    table.onpagechange(1, { reason: "sort" });
    table.onpagechange(5);
    table.onpagesizechange(20);
    table.onpagechange(3, { reason: "page-size" });
    table.onpagechange(2, { reason: "correction" });
    expect(changes.map(([reason]) => reason)).toEqual([
      "page",
      "sort",
      "page",
      "page-size",
      "correction",
    ]);
    expect(state.value).toEqual({
      orderBy: [{ field: "price", direction: "desc" }],
      limit: 20,
      offset: 20,
    });
  });

  it("ignores a press on a header whose field cannot be ordered by, and says so", () => {
    const spy = warnings();
    const { state, changes } = made();
    state.table().onsortchange([{ field: "category", direction: "asc" }]);
    expect([state.orderBy, changes]).toEqual([[], []]);
    said(spy, /rows cannot be ordered by "category"/u);
  });
});

describe("what a state hands a pagination control", () => {
  it("is the page and its size, and takes a press with its reason", () => {
    const { state, changes } = made({ pageSize: 10, pageSizeOptions: [10, 20] });
    const { onpagechange, onpagesizechange, ...values } = state.pagination({ total: 95 });
    expect(values).toEqual({
      page: 1,
      pageSize: 10,
      pageSizeOptions: [10, 20],
      total: 95,
      disabled: undefined,
    });
    onpagechange(7);
    onpagesizechange(20);
    expect([state.page, changes.map(([reason]) => reason)]).toEqual([4, ["page", "page-size"]]);
    expect(state.pagination({ loading: true }).disabled).toBe(true);
  });

  it("corrects no page on a server, where nothing is written", async () => {
    const { state, changes } = made({ pageSize: 10 });
    state.page = 5;
    state.pagination({ total: 12 });
    await Promise.resolve();
    expect([state.page, changes.length]).toEqual([5, 1]);
  });
});
