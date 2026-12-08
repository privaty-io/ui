import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { attribute, tag, text } from "../testing/html.fixture.js";
import type { ListPage } from "./list.fixture.js";
import List from "./list.fixture.svelte";
import { bar, said, warnings } from "./products.fixture.js";

// What a server writes of a list on a query state. A state is made in a component there as
// in a browser, and nothing it hands out writes anything while a server renders.

const page = (props: ListPage = {}): string =>
  render(List as unknown as Component<ListPage>, { props }).body;
const held = (html: string): unknown =>
  JSON.parse(
    (attribute(tag(html, 'data-test="box"'), "data-text") ?? "").replaceAll("&quot;", '"'),
  );

describe("a list on a query state in a server's markup", () => {
  it("has the rows of the state's filter and order, the order in its header and the search in its field", () => {
    const html = page({
      options: {
        initialValue: {
          where: { or: [{ name: { contains: "bri" } }] },
          orderBy: [{ field: "name", direction: "desc" }],
        },
      },
    });
    const words = text(html);
    expect(words.indexOf("brioche")).toBeGreaterThan(-1);
    expect(words.indexOf("Brie")).toBeGreaterThan(words.indexOf("brioche"));
    expect(words).not.toContain("Camembert");
    expect(attribute(tag(html, 'data-column="name"'), "aria-sort")).toBe("descending");
    expect(attribute(tag(html, 'data-ui="search-input.input"'), "value")).toBe("bri");
  });

  it("labels the search field by the config around the state", () => {
    const usual = tag(page(), 'data-ui="search-input.input"');
    const html = page({ config: { labels: { filterBar: { search: "Find a product" } } } });
    expect([
      attribute(usual, "placeholder"),
      attribute(tag(html, 'data-ui="search-input.input"'), "placeholder"),
      text(html).includes("Find a product"),
    ]).toEqual(["Search", "Find a product", true]);
  });

  it("corrects no page: a list without a table is written as the value says", () => {
    const html = page({ plain: true, count: 4, options: { initialValue: { offset: 10 } } });
    expect(held(html)).toEqual({ limit: 5, offset: 10 });
    expect(html).not.toContain('data-test="line"');
  });
});

describe("a list whose view is in the address of a request", () => {
  it("has the rows, the order and the page the address asks for", () => {
    const address = bar('{"limit":5,"offset":5,"orderBy":[{"field":"name","direction":"desc"}]}');
    const html = page({ options: { url: address.binding } });
    const words = text(html);
    expect(held(html)).toEqual({
      limit: 5,
      offset: 5,
      orderBy: [{ field: "name", direction: "desc" }],
    });
    expect(attribute(tag(html, 'data-column="name"'), "aria-sort")).toBe("descending");
    // By code unit a lower-case letter is the last: brioche leads the first page, with Gouda.
    expect(["Feta", "Camembert", "Gouda", "Brie"].map((name) => words.includes(name))).toEqual([
      true,
      true,
      false,
      false,
    ]);
    expect(address.written).toEqual([]);
  });

  it("is the view a page starts with for an address the definition refuses", () => {
    const spy = warnings();
    const address = bar('{"where":{"colour":{"eq":"red"}}}');
    const html = page({ options: { url: address.binding } });
    expect([held(html), address.written]).toEqual([{ limit: 5 }, []]);
    said(spy, /the address holds what the definition refuses/u);
    spy.mockRestore();
  });
});
