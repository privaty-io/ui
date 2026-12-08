import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { box, marked, part, silence, tabStops } from "../testing/page.fixture.js";
import Page from "./header.fixture.svelte";
import type { HeaderPage } from "./header.fixture.js";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const show = (given: HeaderPage = {}): ReturnType<typeof render> => render(Page, given);
const form = (): string | undefined => part("header").dataset.form;
const left = (name: string): number => box(part(name)).left;
const top = (name: string): number => Math.round(box(part(name)).top);
const all: HeaderPage = {
  description: "Stock and deliveries",
  leading: true,
  content: "16rem",
  actions: true,
};

describe("a header with room", () => {
  it("is a row of leading, brand, content and actions, the content between brand and actions", async () => {
    await show({ ...all, themeToggle: true });
    await expect.poll(form).toBe("full");
    const order = ["header.leading", "header.brand", "header.content", "header.actions"];
    expect(order.toSorted((a, b) => left(a) - left(b))).toEqual(order);
    expect(
      new Set(order.map((name) => Math.round(box(part(name)).top + box(part(name)).bottom))).size,
    ).toBe(1);
    const end = box(part("header.actions")).right;
    expect(Math.abs(box(part("header")).right - end)).toBeLessThan(20);
    expect(box(part("header.content")).right).toBeLessThan(left("header.actions"));
    // The toggle comes after the header's own actions.
    const [act, toggle] = [marked("act"), part("theme-toggle")];
    expect(act.compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
  });

  it.for(["comfortable", "compact"] as const)(
    "is as tall as a tile that holds one control, at the %s density",
    async (density) => {
      await show({ ...all, density });
      await expect.poll(form).toBe("full");
      expect(part("header").offsetHeight).toBe(marked("tile").offsetHeight);
    },
  );

  it("is the banner, until it is told to be something else", async () => {
    const page = await show();
    expect(part("header").getAttribute("role")).toBe("banner");
    await page.rerender({ role: "region", label: "Cellar Ops" });
    expect([
      part("header").getAttribute("role"),
      part("header").getAttribute("aria-label"),
    ]).toEqual(["region", "Cellar Ops"]);
  });

  it("tells a list in it to lie in a row", async () => {
    await show({ content: "10rem" });
    expect(marked("nav").dataset.orientation).toBe("horizontal");
  });
});

describe("the brand of a header", () => {
  it("is one link home with the title for its name, where it has an address", async () => {
    const page = await show({ description: "Stock" });
    expect(part("header.brand").tagName).toBe("DIV");
    await page.rerender({ homeHref: "/" });
    const brand = part("header.brand");
    expect([brand.tagName, brand.getAttribute("href"), brand.textContent.trim()]).toEqual([
      "A",
      "/",
      "Fromage HQ Stock",
    ]);
  });

  it("is the project's own where it gives one, which has to name a link", async () => {
    const said = vi.spyOn(console, "warn").mockImplementation(silence);
    const page = await show({ brand: "named", homeHref: "/" });
    expect(part("header.brand").contains(marked("logo"))).toBe(true);
    expect(document.querySelector('[data-ui="header.title"]')).toBeNull();
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
    expect(said.mock.calls).toEqual([]);
    await page.unmount();
    await show({ brand: "nameless", homeHref: "/" });
    await expect.poll(() => said.mock.calls.length).toBe(1);
    expect(String(said.mock.calls.at(0)?.at(0))).toMatch(
      /Header: the brand is a link with no name/u,
    );
  });

  it("cuts a title that has no room, and wraps none", async () => {
    await show({ width: "12rem", title: "The Royal Society for Blue Cheese", actions: true });
    await expect.poll(form).toBe("wrapped");
    const title = part("header.title");
    expect(title.scrollWidth).toBeGreaterThan(title.clientWidth);
    expect(title.offsetHeight).toBeLessThan(30);
    expect(top("header.actions")).toBeLessThan(box(part("header.brand")).bottom);
  });
});

describe("a header that is short of room", () => {
  it("drops the description first", async () => {
    const page = await show({ ...all, width: "60rem" });
    await expect.poll(form).toBe("full");
    await page.rerender({ width: "38rem" });
    await expect.poll(form).toBe("brief");
    expect(part("header.description").getClientRects().length).toBe(0);
    expect("wrapped" in part("header").dataset).toBe(false);
    expect(top("header.content")).toBeLessThan(box(part("header.brand")).bottom);
  });

  it("then gives the content a row of its own, under brand and actions", async () => {
    const page = await show({ ...all, width: "60rem" });
    await expect.poll(form).toBe("full");
    await page.rerender({ width: "22rem" });
    await expect.poll(form).toBe("wrapped");
    expect("wrapped" in part("header").dataset).toBe(true);
    const [content, brand] = [box(part("header.content")), box(part("header.brand"))];
    expect(content.top).toBeGreaterThanOrEqual(brand.bottom);
    expect(top("header.actions")).toBeLessThan(brand.bottom);
    // As wide as the row: from where the leading part starts to where the actions end.
    expect([
      Math.abs(content.left - left("header.leading")) < 1,
      Math.abs(content.right - box(part("header.actions")).right) < 1,
    ]).toEqual([true, true]);
  });

  it("is tabbed through as it is seen: the actions before content that stands under them", async () => {
    const page = await show({ ...all, width: "60rem" });
    await expect.poll(form).toBe("full");
    expect(await tabStops(3)).toEqual(["lead", "mid", "act"]);
    const middle = marked("middle");
    await page.rerender({ width: "22rem" });
    await expect.poll(form).toBe("wrapped");
    expect(await tabStops(3)).toEqual(["lead", "act", "mid"]);
    // Moved, and not made again.
    expect(marked("middle")).toBe(middle);
    await page.rerender({ width: "60rem" });
    await expect.poll(form).toBe("full");
    expect(await tabStops(3)).toEqual(["lead", "mid", "act"]);
  });
});
