import type { QueryInput } from "@privaty/query";
import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it, vi } from "vitest";
import { kind, organic, type ProductFields } from "../state/products.fixture.js";
import { attribute, tag, tags, text } from "../testing/html.fixture.js";
import type { BarPage, Changed } from "./bar.fixture.js";
import Bar from "./bar.fixture.svelte";

// What a server writes of a filter bar: the state's search, presets and chips, with every
// editor closed, and nothing written to the state on the way.

const page = (props: BarPage = {}): string =>
  render(Bar as unknown as Component<BarPage>, { props }).body;

const view: QueryInput<ProductFields> = {
  where: {
    and: [
      { price: { gte: 5 } },
      { organic: { eq: true } },
      { category: { eq: "wine" } },
      { or: [{ name: { contains: "bri" } }] },
      { not: { addedOn: { lt: "2026-01-01" } } },
    ],
  },
};

describe("a filter bar in a server's markup", () => {
  it("has the search text, the preset states and a chip for each entry, and no editor", () => {
    const onchange = vi.fn<Changed>();
    const html = page({ onchange, options: { presets: [organic, kind], initialValue: view } });
    const bar = tag(html, 'data-ui="filter-bar"');
    expect([attribute(bar, "role"), attribute(bar, "aria-label")]).toEqual(["group", "Filters"]);
    expect(attribute(tag(html, 'data-ui="search-input.input"'), "value")).toBe("bri");
    expect(attribute(tag(html, 'aria-pressed="'), "aria-pressed")).toBe("true");
    expect(tags(html, 'data-ui="filter-bar.chip"')).toHaveLength(2);
    const words = text(html);
    expect(words).toContain("price is at least 5");
    expect(words).toContain("Custom filter");
    expect(words).not.toContain("organic is");
    expect(words).not.toContain("category is");
    expect(tags(html, 'data-ui="filter-bar.editor"')).toEqual([]);
    expect(onchange).not.toHaveBeenCalled();
  });

  it("names a chip's label as the popover's trigger, and has a text for a chip that cannot be pressed", () => {
    const html = page({ options: { initialValue: { where: { price: { gte: 5 } } } } });
    const label = tag(html, 'data-ui="tag.label"');
    expect([label.startsWith("<button"), attribute(label, "aria-haspopup")]).toEqual([
      true,
      "dialog",
    ]);
    expect(attribute(label, "aria-expanded")).toBe("false");
    const off = page({
      bar: { disabled: true },
      options: { initialValue: { where: { price: { gte: 5 } } } },
    });
    expect(tag(off, 'data-ui="tag.label"').startsWith("<span")).toBe(true);
    expect(tag(off, 'data-ui="filter-bar.add"')).toContain("disabled");
  });

  it("is the same from metadata that came as data", () => {
    const html = page({ sent: true, options: { initialValue: view } });
    expect(text(html)).toContain("price is at least 5");
    expect(tags(html, 'data-ui="filter-bar.chip"')).toHaveLength(4);
  });
});
