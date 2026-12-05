import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { attribute, tag, tags } from "../testing/html.fixture.js";
import Pagination from "./pagination.svelte";
import type { PaginationProps } from "./types.js";

const PaginationOf = Pagination as unknown as Component<PaginationProps>;
const href = (page: number): string => `?page=${String(page)}`;

describe("a pagination on the server", () => {
  it("is written in its full form, with nothing measured", () => {
    const props = { page: 5, pageCount: 20, firstLast: true, pageSizeOptions: [25, 50] };
    const { body } = render(PaginationOf, { props });
    const root = tag(body, 'data-ui="pagination"');
    expect([
      root.startsWith("<nav"),
      attribute(root, "aria-label"),
      attribute(root, "data-layout"),
    ]).toEqual([true, "Pagination", undefined]);
    const items = tags(body, 'data-ui="pagination.item"');
    expect(items.map((item) => attribute(item, "aria-label"))).toEqual([
      "Page 1",
      "Page 4",
      "Page 5",
      "Page 6",
      "Page 20",
    ]);
    expect(items.map((item) => attribute(item, "aria-current"))).toEqual([
      undefined,
      undefined,
      "page",
      undefined,
      undefined,
    ]);
    expect(tags(body, 'data-ui="pagination.ellipsis"')).toHaveLength(2);
    expect(body).toContain("Page 5 of 20");
    expect(body).toContain('data-ui="pagination.page-size"');
    expect(attribute(tag(body, 'data-ui="pagination.first"'), "aria-disabled")).toBeUndefined();
  });

  it("writes links with their addresses, and the ones that go nowhere without", () => {
    const { body } = render(PaginationOf, { props: { page: 1, pageCount: 3, href } });
    const previous = tag(body, 'data-ui="pagination.previous"');
    expect([
      previous.startsWith("<a"),
      attribute(previous, "href"),
      attribute(previous, "role"),
      attribute(previous, "aria-disabled"),
      attribute(previous, "tabindex"),
    ]).toEqual([true, undefined, "link", "true", "0"]);
    expect(tags(body, 'data-ui="pagination.item"').map((item) => attribute(item, "href"))).toEqual([
      undefined,
      "?page=2",
      "?page=3",
    ]);
    expect(attribute(tag(body, 'data-ui="pagination.next"'), "href")).toBe("?page=2");
  });
});
