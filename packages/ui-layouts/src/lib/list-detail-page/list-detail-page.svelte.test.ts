import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-svelte";
import { box, focused, lengthOf, marked, part } from "../testing/page.fixture.js";
import type { ListDetailPagePage } from "./list-detail-page.fixture.js";
import Page from "./list-detail-page.fixture.svelte";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const show = (given: ListDetailPagePage = {}): ReturnType<typeof render> => render(Page, given);
const [list, detail] = [
  (): HTMLElement => part("list-detail-page.list"),
  (): HTMLElement => part("list-detail-page.detail"),
];
const named = (pane: HTMLElement): string =>
  pane.getAttribute("aria-label") ??
  document
    .querySelector(`#${CSS.escape(pane.getAttribute("aria-labelledby") ?? "none")}`)
    ?.textContent.trim() ??
  "";
const shown = (element: Element): boolean => getComputedStyle(element).display !== "none";

describe("a list beside a detail on a large screen", () => {
  it("has the two panes side by side, the list at a width from a token", async () => {
    const page = await show();
    const root = part("list-detail-page");
    expect([root.offsetHeight, list().offsetHeight, detail().offsetHeight]).toEqual([
      384, 384, 384,
    ]);
    expect(box(list()).width).toBe(lengthOf("18rem"));
    expect(Math.round(box(detail()).left - box(list()).right)).toBe(
      lengthOf("var(--ui-gutter)", root),
    );
    expect(Math.round(box(detail()).right)).toBe(Math.round(box(root).right));
    await page.rerender({ style: "--ui-list-detail-page-list-width: 12rem" });
    expect(box(list()).width).toBe(lengthOf("12rem"));
  });

  it("is the main landmark, with two regions that have names", async () => {
    const page = await show();
    const root = part("list-detail-page");
    expect([root.getAttribute("role"), root.id, "open" in root.dataset]).toEqual([
      "main",
      "main",
      false,
    ]);
    const title = list().querySelector("h1");
    expect([title?.textContent.trim(), named(list()), named(detail())]).toEqual([
      "Orders",
      "Orders",
      "Details",
    ]);
    expect([list().tagName, detail().tagName]).toEqual(["SECTION", "SECTION"]);
    await page.rerender({ listTitle: null });
    expect([list().querySelector("h1"), named(list())]).toEqual([null, "List"]);
  });

  it("says that nothing is chosen while nothing is, in words of the page's own if it has some", async () => {
    const page = await show();
    expect(part("list-detail-page.empty").textContent.trim()).toBe("Nothing selected");
    await page.rerender({ custom: true });
    expect(part("list-detail-page.empty").contains(marked("none"))).toBe(true);
    await userEvent.click(marked("entry-1"));
    expect(document.querySelector('[data-ui="list-detail-page.empty"]')).toBeNull();
  });
});

describe("the detail pane on a large screen", () => {
  it("shows the detail the page opens, with no way back, and leaves the focus in the list", async () => {
    await show({ titled: true });
    await userEvent.click(marked("entry-2"));
    expect([
      "open" in part("list-detail-page").dataset,
      marked("chosen").textContent.trim(),
    ]).toEqual([true, "Order 2 in full"]);
    const heading = detail().querySelector("h2");
    expect([heading?.textContent.trim(), named(detail())]).toEqual(["Order 2", "Order 2"]);
    expect(shown(part("list-detail-page.back"))).toBe(false);
    expect([focused(), list().inert, detail().inert]).toEqual(["entry-2", false, false]);
  });

  it("has no row for a header that has neither a title nor a way back", async () => {
    await show({ open: true });
    expect(shown(part("list-detail-page.header"))).toBe(false);
    expect(box(marked("chosen")).top - box(detail()).top).toBeLessThan(12);
  });

  it("scrolls each pane by itself", async () => {
    await show({ open: true, entries: 30, lines: 30 });
    expect(list().scrollHeight).toBeGreaterThan(list().clientHeight);
    detail().scrollTop = 150;
    expect([detail().scrollTop, list().scrollTop]).toEqual([150, 0]);
    expect(getComputedStyle(detail()).overscrollBehaviorY).toBe("contain");
  });

  it("makes a pane a tab stop while it overflows and holds nothing to stop at", async () => {
    await show({ open: true, lines: 30, plain: true });
    await expect.poll(() => "scrollStop" in detail().dataset).toBe(true);
    expect([detail().tabIndex, "scrollStop" in list().dataset]).toEqual([0, false]);
    detail().focus();
    await userEvent.keyboard("{PageDown}");
    await expect.poll(() => detail().scrollTop).toBeGreaterThan(100);
  });
});
