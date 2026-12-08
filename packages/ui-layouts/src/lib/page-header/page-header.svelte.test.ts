import { defaultUiConfig } from "@privaty/ui";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { box, marked, part, silence, tabStops } from "../testing/page.fixture.js";
import Page from "./page-header.fixture.svelte";
import type { PageHeaderHandle, PageHeaderPage } from "./page-header.fixture.js";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const show = (given: PageHeaderPage = {}): ReturnType<typeof render> => render(Page, given);
const stacked = (): boolean => "stacked" in part("page-header").dataset;
const all: PageHeaderPage = {
  description: "Fromagerie du Lac",
  backHref: "/orders",
  breadcrumbs: true,
  leading: true,
  actions: true,
  content: true,
};

const at = (name: string): DOMRect => box(part(`page-header.${name}`));

describe("a page header", () => {
  it("holds the page's one heading, and what is said of it as a paragraph after it", async () => {
    await show({ description: "Fromagerie du Lac" });
    const [title, description] = [part("page-header.title"), part("page-header.description")];
    expect([
      title.tagName,
      title.textContent.trim(),
      document.querySelectorAll("h1").length,
    ]).toEqual(["H1", "Order 4711", 1]);
    expect([description.tagName, description.textContent.trim()]).toEqual([
      "P",
      "Fromagerie du Lac",
    ]);
    expect(box(description).top).toBeGreaterThanOrEqual(box(title).bottom);
    expect(box(description).left).toBe(box(title).left);
  });

  it("has a back link that is a link, named by the page or by config", async () => {
    const page = await show({ backHref: "/orders" });
    const back = part("page-header.back");
    expect([back.tagName, back.getAttribute("href"), back.getAttribute("aria-label")]).toEqual([
      "A",
      "/orders",
      "Back",
    ]);
    expect(back.querySelector("svg")).toBeInstanceOf(SVGElement);
    expect(defaultUiConfig.icons.chevronLeft).toBeDefined();
    await page.rerender({ backLabel: "Back to orders" });
    expect(part("page-header.back").getAttribute("aria-label")).toBe("Back to orders");
  });
});

describe("the parts of a page header", () => {
  it("puts each part in its place, and is tabbed through in the order it is seen in", async () => {
    const page = await show(all);
    expect(at("breadcrumbs").bottom).toBeLessThanOrEqual(at("heading").top);
    expect([
      at("leading").right <= at("back").left,
      at("back").right <= at("heading").left,
    ]).toEqual([true, true]);
    expect(at("actions").top).toBeLessThan(at("heading").bottom);
    expect(box(part("page-header")).right - at("actions").right).toBeLessThan(1);
    expect(at("content").top).toBeGreaterThanOrEqual(at("heading").bottom);
    expect(await tabStops(6)).toEqual([
      "crumb",
      "lead",
      "page-header.back",
      "act",
      "more",
      "filter",
    ]);
    const header = part("page-header");
    expect([
      header.dataset.mark,
      (page.component as unknown as PageHeaderHandle).element(),
    ]).toEqual(["kept", header]);
  });

  it("warns of a second one in the page", async () => {
    const said = vi.spyOn(console, "warn").mockImplementation(silence);
    await show({ twice: true });
    await expect.poll(() => said.mock.calls.length).toBeGreaterThan(0);
    expect(String(said.mock.calls.at(0)?.at(0))).toMatch(
      /PageHeader: two of them are in the page/u,
    );
  });
});

describe("a page header that is short of room", () => {
  it("gives the actions a line of their own under the title, at its start", async () => {
    const page = await show({ ...all, width: "50rem" });
    await expect.poll(() => part("page-header.actions").offsetWidth).toBeGreaterThan(0);
    expect(stacked()).toBe(false);
    await page.rerender({ width: "22rem" });
    await expect.poll(stacked).toBe(true);
    const [actions, heading] = [box(part("page-header.actions")), box(part("page-header.heading"))];
    expect(actions.top).toBeGreaterThanOrEqual(heading.bottom);
    expect(actions.left - box(part("page-header")).left).toBeLessThan(1);
    expect(await tabStops(4)).toEqual(["lead", "page-header.back", "act", "more"]);
    await page.rerender({ width: "50rem" });
    await expect.poll(stacked).toBe(false);
  });

  it("hides the trail beside a back link, from everything, and keeps it without one", async () => {
    const page = await show({ ...all, width: "22rem" });
    expect(getComputedStyle(part("page-header.breadcrumbs")).display).toBe("none");
    expect(marked("crumb").getClientRects().length).toBe(0);
    expect(part("page-header.back").getClientRects().length).toBe(1);
    await page.rerender({ backHref: undefined });
    expect(getComputedStyle(part("page-header.breadcrumbs")).display).not.toBe("none");
  });

  it("wraps a long title onto more lines and cuts nothing of it", async () => {
    await show({
      width: "14rem",
      title: "Deliveries from the Fromagerie du Lac in the first week",
    });
    const title = part("page-header.title");
    const line = Number(getComputedStyle(title).lineHeight.replace(/px$/u, ""));
    expect(title.offsetHeight).toBeGreaterThan(2 * line);
    expect(title.scrollWidth).toBeLessThanOrEqual(title.clientWidth);
  });
});
