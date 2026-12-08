import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { attribute, tag, text } from "../testing/html.fixture.js";
import type { ListPage } from "./list.fixture.js";
import List from "./list.fixture.svelte";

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
