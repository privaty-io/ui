import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { fakeRowsSource } from "../testing.js";
import { TableController } from "../index.js";
import {
  crowd,
  people,
  plain,
  sortable,
  wide,
  type Person,
  type TablePage,
} from "./table.fixture.js";
import Page from "./table.fixture.svelte";

// What a server writes of a table: every column and every row, before a script has run.

const PageOf = Page as unknown as Component<TablePage>;

/** The opening tags that hold `marker`, without their classes. A class may hold a `>`. */
function tags(html: string, marker: string): string[] {
  const all = html.match(/<[a-z]+\b(?:[^>"]|"[^"]*")*>/gu) ?? [];
  return all.filter((tag) => tag.includes(marker)).map((tag) => tag.replace(/ class="[^"]*"/u, ""));
}

const attribute = (tag: string, name: string): string | undefined =>
  new RegExp(` ${name}="([^"]*)"`, "u").exec(tag)?.[1];

function served(page: Partial<TablePage>): string {
  return render(PageOf, { props: { rows: people, columns: plain, ...page } }).body;
}

describe("a table, rendered on a server", () => {
  it("has every column and every row", () => {
    const body = served({});
    expect(
      tags(body, 'data-ui="table.header"').map((tag) => attribute(tag, "data-column")),
    ).toEqual(["name", "city", "age"]);
    expect(tags(body, 'data-ui="table.row"')).toHaveLength(3);
    expect(tags(body, 'data-ui="table.cell"')).toHaveLength(9);
    expect([body.includes(">Aarhus<"), body.includes(">2027<")]).toEqual([true, true]);
    expect(tags(body, 'data-ui="table.table"').at(0)).toContain(' aria-label="People"');
    expect(tags(body, 'data-ui="table"').at(0)).not.toContain("data-loading");
  });

  it("has its pinned columns at their edges, placed by the widths they declare", () => {
    const scattered = [wide.at(2), wide.at(5), wide.at(0), wide.at(1)].filter(
      (column) => column !== undefined,
    );
    const headers = tags(served({ columns: scattered }), 'data-ui="table.header"');
    expect(headers.map((tag) => attribute(tag, "data-column"))).toEqual([
      "name",
      "id",
      "city",
      "age",
    ]);
    expect(headers.map((tag) => attribute(tag, "data-pin"))).toEqual([
      "start",
      "start",
      undefined,
      "end",
    ]);
    expect(headers.map((tag) => attribute(tag, "style"))).toEqual([
      "width: 6rem; min-width: 6rem; max-width: 6rem; inset-inline-start: 0px",
      "width: 4rem; min-width: 4rem; max-width: 4rem; inset-inline-start: calc(6rem)",
      "width: 12rem; min-width: 12rem; max-width: 12rem",
      "width: 5rem; min-width: 5rem; max-width: 5rem; inset-inline-end: 0px",
    ]);
    expect([
      headers.at(0)?.includes("data-pin-lead"),
      headers.at(1)?.includes("data-pin-edge"),
    ]).toEqual([true, true]);
  });
});

describe("what else a server writes of a table", () => {
  it("has its group row and its summary", () => {
    const body = served({
      columns: [...wide.slice(0, 5), { field: "age", label: "Age", counted: true }],
    });
    expect(tags(body, 'scope="colgroup"').map((tag) => attribute(tag, "colspan"))).toEqual(["2"]);
    expect(tags(body, 'data-ui="table.summary"')).toHaveLength(6);
    expect(body).toContain(">3/3<");
  });

  it("has its header and that it loads, and no rows and no empty state, for a source that has yet to load", () => {
    const body = served({ rows: fakeRowsSource<Person>() });
    expect(tags(body, 'data-ui="table.header"')).toHaveLength(3);
    expect(tags(body, 'data-ui="table"').at(0)).toContain('data-loading=""');
    expect([tags(body, 'data-ui="table.row"'), tags(body, 'data-ui="table.empty"')]).toEqual([
      [],
      [],
    ]);
  });

  it("says that it is empty", () => {
    const body = served({ rows: [] });
    expect(tags(body, 'data-ui="table.empty"').map((tag) => attribute(tag, "colspan"))).toEqual([
      "3",
    ]);
    expect(body).toContain("No rows");
  });
});

// Without the classes, which may hold a `>`, and without the marks of the framework.
const bare = (body: string): string =>
  body.replaceAll(/ class="[^"]*"/gu, "").replaceAll(/<!--[^>]*-->/gu, "");
const cells = (body: string): string[] =>
  [...bare(body).matchAll(/data-ui="table\.cell" data-column="name"[^>]*>([^<]*)</gu)].map(
    (found) => (found[1] ?? "").trim(),
  );
const sorts = (body: string): (string | undefined)[] =>
  tags(body, 'data-ui="table.header"').map((tag) => attribute(tag, "aria-sort"));

describe("the order and the page of a table, rendered on a server", () => {
  it("are what the props say: the sorted header, the rows of the page and the pagination", () => {
    const body = served({
      rows: crowd(5),
      columns: sortable,
      sort: [{ field: "name", direction: "desc" }],
      paginated: true,
      page: 2,
      pageSize: 2,
    });
    expect([cells(body), sorts(body)]).toEqual([
      ["Person 3", "Person 2"],
      ["descending", undefined, undefined, undefined],
    ]);
    expect(tags(body, 'data-ui="table.sort"').map((tag) => tag.slice(1, 7))).toEqual([
      "button",
      "button",
      "button",
    ]);
    expect(body).toContain("3\u20134 of 5");
    expect(tags(body, 'data-ui="pagination"')).toHaveLength(1);
  });

  it("are the controller's where it has one, and each request has its own", () => {
    const one = new TableController({ page: 3, pageSize: 2 });
    const other = new TableController({ sort: [{ field: "name", direction: "desc" }] });
    const pages = [one, other].map((controller) =>
      cells(served({ rows: crowd(5), columns: sortable, paginated: true, controller })),
    );
    expect(pages.map((names) => names.at(0))).toEqual(["Person 5", "Person 5"]);
    expect(pages.map((names) => names.length)).toEqual([1, 5]);
    expect([one.attached, one.sort, other.page]).toEqual([false, [], 1]);
  });

  it("show the rows as given, and no pagination, where the pages are held elsewhere without a total", () => {
    const body = served({ rows: crowd(3), processing: "external", paginated: true, page: 4 });
    expect(tags(body, 'data-ui="table.row"')).toHaveLength(3);
    expect(tags(body, 'data-ui="table.pagination"')).toHaveLength(0);
  });
});
