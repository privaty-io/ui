import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import {
  markup,
  part,
  parts,
  pointerAway,
  silence,
  stage,
  text,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Arrangements from "./tile.fixture.svelte";
import Tile from "./tile.svelte";

type Rendered = Awaited<ReturnType<typeof render>>;

function arrangements(props: { twoHeaders?: boolean } = {}): Promise<Rendered> {
  return render(Arrangements, props);
}

function tile(screen: Rendered, name: string): HTMLElement {
  const found = screen.container.querySelector<HTMLElement>(`[data-test="${name}"]`);
  if (!found) throw new Error(`no tile marked ${name}`);
  return found;
}

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("Tile", () => {
  it("is a section with the surface, a hairline, a radius and padding from the tokens", async () => {
    const { container } = await stage(Tile, [{ children: text("Body") }]);
    const element = part(container, "tile");
    const style = getComputedStyle(element);
    expect(element.tagName).toBe("SECTION");
    expect(element.dataset.variant).toBe("surface");
    expect(style.borderTopWidth).toBe("1px");
    expect(style.borderTopStyle).toBe("solid");
    expect(style.padding).toBe("6px");
    expect(style.borderTopLeftRadius).not.toBe("0px");
    expect(style.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  });

  it("takes its padding from density", async () => {
    const { container } = await stage(Tile, [{ children: text("Body") }], { density: "compact" });
    expect(getComputedStyle(part(container, "tile")).padding).toBe("4px");
  });
});

describe("Tile and its name", () => {
  it("is a region named by its title, with the header first", async () => {
    const screen = await arrangements();
    const titled = tile(screen, "titled");
    const header = part(titled, "tile-header");
    expect(titled.firstElementChild).toBe(header);
    expect(titled.getAttribute("aria-labelledby")).toBe(part(header, "tile-header.title").id);
    expect(part(header, "tile-header.description").textContent.trim()).toBe("This month");
    expect(part(header, "tile-header.actions").querySelector("button")).not.toBeNull();
    await expect.element(screen.getByRole("region", { name: "Orders" })).toBeInTheDocument();
  });

  it("is named the same way by a header written by hand", async () => {
    const screen = await arrangements();
    await expect
      .element(screen.getByRole("region", { name: "Written by hand" }))
      .toBeInTheDocument();
    const byHand = tile(screen, "by-hand");
    expect(byHand.getAttribute("aria-labelledby")).toBe(part(byHand, "tile-header.title").id);
  });

  it("is not a landmark without a header or a name", async () => {
    const screen = await arrangements();
    const plain = tile(screen, "plain");
    expect(plain.hasAttribute("aria-labelledby")).toBe(false);
    expect(plain.hasAttribute("role")).toBe(false);
    // Outer and the three tiles with a header of their own; the plain one is not among them.
    expect(screen.getByRole("region").elements()).not.toContain(plain);
  });

  it("is named by aria-label when it is given one", async () => {
    const screen = await stage(Tile, [{ children: text("Body"), "aria-label": "Activity" }]);
    await expect.element(screen.getByRole("region", { name: "Activity" })).toBeInTheDocument();
  });
});

describe("Tile, flush and cued", () => {
  it("has no padding when flush, and its header keeps the inset over a hairline", async () => {
    const screen = await arrangements();
    const flush = tile(screen, "flush");
    const header = getComputedStyle(part(flush, "tile-header"));
    expect(flush.dataset.flush).toBe("");
    expect(getComputedStyle(flush).padding).toBe("0px");
    expect(getComputedStyle(flush).overflow).toBe("clip");
    expect(header.padding).toBe("6px");
    expect(header.marginBottom).toBe("0px");
    expect(header.borderBottomWidth).toBe("1px");
    expect(header.borderBottomStyle).toBe("solid");
  });

  it("warms its border while focus is inside, and nothing in it moves", async () => {
    const screen = await arrangements();
    const titled = tile(screen, "titled");
    const other = tile(screen, "by-hand");
    const body = titled.querySelector('[data-test="titled-body"]');
    const resting = getComputedStyle(titled).borderTopColor;
    const place = JSON.stringify(body?.getBoundingClientRect());

    titled.querySelector("button")?.focus();
    expect(getComputedStyle(titled).borderTopColor).not.toBe(resting);
    expect(getComputedStyle(other).borderTopColor).toBe(resting);
    expect(JSON.stringify(body?.getBoundingClientRect())).toBe(place);

    tile(screen, "inset").querySelector("button")?.focus();
    expect(getComputedStyle(titled).borderTopColor).toBe(resting);
  });

  it("warms its border under the pointer only when something in it takes focus", async () => {
    const screen = await arrangements();
    const titled = tile(screen, "titled");
    const plain = tile(screen, "plain");
    const resting = getComputedStyle(plain).borderTopColor;

    await userEvent.hover(titled);
    expect(getComputedStyle(titled).borderTopColor).not.toBe(resting);
    await userEvent.hover(plain);
    expect(getComputedStyle(plain).borderTopColor).toBe(resting);
    expect(getComputedStyle(titled).borderTopColor).toBe(resting);
  });
});

describe("Tile and what it is given", () => {
  it("arranges its children by the layout classes it is given", async () => {
    const { container } = await stage(Tile, [
      { children: markup("<p>One</p>"), class: "grid grid-cols-2 p-10" },
    ]);
    const style = getComputedStyle(part(container, "tile"));
    expect(style.display).toBe("grid");
    expect(style.padding).toBe("40px");
  });

  it("passes other props to the section and binds it as ref", async () => {
    const { container, refs } = await stage(
      Tile,
      [{ children: text("Body"), id: "orders", "data-test": "mark" }],
      { bindRefs: true },
    );
    const element = part(container, "tile");
    expect(element.id).toBe("orders");
    expect(element.dataset.test).toBe("mark");
    expect(refs()).toEqual([element]);
  });
});

describe("an inset Tile", () => {
  it("is set apart from the surface around it by its fill, not by a border", async () => {
    const screen = await arrangements();
    const inset = getComputedStyle(tile(screen, "inset"));
    const outer = getComputedStyle(tile(screen, "outer"));
    expect(tile(screen, "inset").dataset.variant).toBe("inset");
    expect(inset.backgroundColor).not.toBe(outer.backgroundColor);
    // The border is there for forced colors, and transparent otherwise.
    expect(inset.borderTopWidth).toBe("1px");
    expect(inset.borderTopColor).toBe("rgba(0, 0, 0, 0)");
  });

  it("is a named group with a level 3 heading, and shows no cue", async () => {
    const screen = await arrangements();
    const inset = tile(screen, "inset");
    const resting = getComputedStyle(inset).borderTopColor;
    expect(inset.getAttribute("role")).toBe("group");
    expect(part(inset, "tile-header.title").tagName).toBe("H3");
    await expect.element(screen.getByRole("group", { name: "Inner" })).toBeInTheDocument();
    inset.querySelector("button")?.focus();
    expect(getComputedStyle(inset).borderTopColor).toBe(resting);
  });
});

describe("Tile in development", () => {
  it("warns about a second header, and the first one names the tile", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const screen = await arrangements({ twoHeaders: true });
    const byHand = tile(screen, "by-hand");
    const [first] = parts(byHand, "tile-header.title");
    await expect.poll(() => byHand.getAttribute("aria-labelledby")).toBe(first?.id);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("more than one TileHeader"));
  });

  it("warns about a description or actions with no title", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await stage(Tile, [{ children: text("Body"), description: "Orphan" }]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("need a title"));
  });

  it("takes default props from config", async () => {
    const { container } = await stage(
      Tile,
      [
        { children: text("Body"), title: "Orders" },
        { children: text("Body"), variant: "surface" },
      ],
      { config: { defaults: { Tile: { variant: "inset", headingLevel: 4, flush: true } } } },
    );
    const [fromConfig, own] = parts(container, "tile");
    expect(fromConfig?.dataset.variant).toBe("inset");
    expect(fromConfig.dataset.flush).toBe("");
    expect(part(fromConfig, "tile-header.title").tagName).toBe("H4");
    expect(own?.dataset.variant).toBe("surface");
  });
});
