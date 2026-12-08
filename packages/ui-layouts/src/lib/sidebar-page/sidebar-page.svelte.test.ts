import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-svelte";
import {
  box,
  focused,
  lengthOf,
  marked,
  part,
  parts,
  px,
  still,
  tabStops,
} from "../testing/page.fixture.js";
import type { Collapsed, SidebarPagePage } from "./sidebar-page.fixture.js";
import Page from "./sidebar-page.fixture.svelte";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const show = (given: SidebarPagePage = {}): ReturnType<typeof render> => render(Page, given);
const state = (): string => marked("state").textContent.trim();
const width = (name: string): number => box(part(name)).width;
const toggle = (): HTMLElement => part("sidebar-page.toggle");
const middle = (element: Element): number => box(element).left + box(element).width / 2;
const rail = (): boolean => "collapsed" in part("sidebar-page").dataset;

describe("a page with a sidebar on a large screen", () => {
  it("has the sidebar and the main area side by side, the gutter between them", async () => {
    await show();
    const [page, sidebar, main] = [
      part("sidebar-page"),
      part("sidebar-page.sidebar"),
      part("sidebar-page.main"),
    ];
    expect([page.offsetHeight, sidebar.offsetHeight, main.offsetHeight]).toEqual([384, 384, 384]);
    expect(width("sidebar-page.sidebar")).toBe(lengthOf("15rem"));
    expect(Math.round(box(main).left - box(sidebar).right)).toBe(
      lengthOf("var(--ui-gutter)", page),
    );
    expect(Math.round(box(main).right)).toBe(Math.round(box(page).right));
    expect(document.querySelector('[data-ui="sidebar-page.bar"]')).toBeNull();
    expect([page.dataset.side, rail()]).toEqual(["left", false]);
  });

  it("takes its widths from tokens", async () => {
    await show({
      style: "--ui-sidebar-page-sidebar-width: 20rem; --ui-sidebar-page-rail-width: 5rem",
    });
    expect(width("sidebar-page.sidebar")).toBe(lengthOf("20rem"));
    await userEvent.click(toggle());
    await expect.poll(() => width("sidebar-page.sidebar")).toBe(lengthOf("5rem"));
  });

  it("has a main area that scrolls by itself and is the main landmark", async () => {
    await show({ lines: 20 });
    const [main, sidebar] = [part("sidebar-page.main"), part("sidebar-page.sidebar")];
    expect([main.getAttribute("role"), main.id, main.tagName]).toEqual(["main", "main", "SECTION"]);
    expect(main.scrollHeight).toBeGreaterThan(main.clientHeight);
    main.scrollTop = 200;
    expect([main.scrollTop, sidebar.scrollTop, box(sidebar).top]).toEqual([200, 0, box(main).top]);
    expect(getComputedStyle(main).overscrollBehaviorY).toBe("contain");
    expect(sidebar.getAttribute("role")).toBeNull();
  });
});

describe("the sidebar of a page on a large screen", () => {
  it("scrolls a list of navigation in the sidebar, with what follows it at the bottom", async () => {
    await show({ entries: 30 });
    const [sidebar, list, after] = [
      part("sidebar-page.sidebar"),
      part("nav-list.scroller"),
      marked("after"),
    ];
    expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    expect(sidebar.scrollHeight).toBe(sidebar.clientHeight);
    const inner = box(sidebar).bottom - px(getComputedStyle(sidebar).paddingBottom) - 1;
    expect(Math.abs(box(after).bottom - inner)).toBeLessThan(1);
    expect(box(marked("brand")).top).toBeGreaterThan(box(toggle()).bottom - 1);
  });

  it("keeps what follows a short list at the bottom as well", async () => {
    await show({ entries: 2 });
    const sidebar = part("sidebar-page.sidebar");
    const inner = box(sidebar).bottom - px(getComputedStyle(sidebar).paddingBottom) - 1;
    expect(Math.abs(box(marked("after")).bottom - inner)).toBeLessThan(1);
  });
});

describe("the toggle of a sidebar on a large screen", () => {
  it("collapses the sidebar to a rail and expands it, and stays where the focus is", async () => {
    const changed = vi.fn<Collapsed>();
    await show({ oncollapsedchange: changed });
    const page = part("sidebar-page");
    expect([toggle().getAttribute("aria-expanded"), toggle().getAttribute("aria-label")]).toEqual([
      "true",
      "Collapse navigation",
    ]);
    expect(toggle().getAttribute("aria-controls")).toBe(part("sidebar-page.sidebar").id);
    await userEvent.click(toggle());
    const fits = lengthOf(
      "calc(var(--ui-control-height) + 2 * var(--ui-tile-padding) + 2 * var(--ui-line-width))",
      page,
    );
    await expect.poll(() => width("sidebar-page.sidebar")).toBe(fits);
    expect([rail(), state(), focused()]).toEqual([true, "rail closed", "sidebar-page.toggle"]);
    expect([toggle().getAttribute("aria-expanded"), toggle().getAttribute("aria-label")]).toEqual([
      "false",
      "Expand navigation",
    ]);
    expect(changed.mock.calls).toEqual([[true, {}]]);
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => width("sidebar-page.sidebar")).toBe(lengthOf("15rem"));
    expect([rail(), state(), changed.mock.calls.at(-1)]).toEqual([
      false,
      "wide closed",
      [false, {}],
    ]);
  });

  it("stands at the end of its row, and in the middle of a rail", async () => {
    await show();
    const sidebar = part("sidebar-page.sidebar");
    const end = (): number => box(sidebar).right - px(getComputedStyle(sidebar).paddingRight) - 1;
    expect(Math.abs(box(toggle()).right - end())).toBeLessThan(1);
    await userEvent.click(toggle());
    await expect.poll(() => width("sidebar-page.sidebar")).toBeLessThan(100);
    expect(Math.abs(middle(toggle()) - middle(sidebar))).toBeLessThan(1);
  });
});

describe("the state of a sidebar on a large screen", () => {
  it("follows a value the page sets, and says nothing of it", async () => {
    const changed = vi.fn<Collapsed>();
    const page = await show({ collapsed: true, oncollapsedchange: changed });
    expect([rail(), marked("brand").textContent.trim()]).toEqual([true, "C"]);
    expect("collapsed" in marked("entry-0").closest("li")!.dataset).toBe(true);
    await page.rerender({ collapsed: false });
    expect([rail(), marked("brand").textContent.trim(), changed.mock.calls.length]).toEqual([
      false,
      "Cellar",
      0,
    ]);
  });

  it("is not there on a page whose sidebar is never a rail", async () => {
    await show({ collapsible: false, collapsed: true });
    expect(document.querySelector('[data-ui="sidebar-page.toggle"]')).toBeNull();
    expect([rail(), width("sidebar-page.sidebar")]).toEqual([false, lengthOf("15rem")]);
    expect(parts("sidebar-toggle")).toEqual([]);
  });
});

describe("the arrangement of a page with a sidebar", () => {
  it("has the sidebar after the main area on the right, for the eye and for the keyboard", async () => {
    await show({ side: "right" });
    const [page, sidebar, main] = [
      part("sidebar-page"),
      part("sidebar-page.sidebar"),
      part("sidebar-page.main"),
    ];
    expect(page.dataset.side).toBe("right");
    expect(box(sidebar).left).toBeGreaterThan(box(main).right);
    expect(main.compareDocumentPosition(sidebar) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
    expect(await tabStops(2)).toEqual(["inside", "sidebar-page.toggle"]);
  });

  it("has no tile and no landmark for a main area that another scaffold takes", async () => {
    await show({ bare: true });
    const main = part("sidebar-page.main");
    expect([main.tagName, main.getAttribute("role"), main.hasAttribute("id")]).toEqual([
      "DIV",
      null,
      false,
    ]);
    expect("bare" in part("sidebar-page").dataset).toBe(true);
    expect(getComputedStyle(main).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect([getComputedStyle(main).display, getComputedStyle(main).overflowY]).toEqual([
      "flex",
      "visible",
    ]);
  });

  it("has a main area the keyboard can scroll, where it holds nothing to stop at", async () => {
    await show({ lines: 30, plain: true });
    const main = part("sidebar-page.main");
    await expect.poll(() => "scrollStop" in main.dataset).toBe(true);
    expect([main.tabIndex, main.getAttribute("role")]).toEqual([0, "main"]);
    main.focus();
    await userEvent.keyboard("{PageDown}");
    await expect.poll(() => main.scrollTop).toBeGreaterThan(100);
  });

  it("changes its width in the time of a motion token, and in none without motion", async () => {
    const page = await show();
    const sidebar = part("sidebar-page.sidebar");
    expect(getComputedStyle(sidebar).transitionProperty).toBe("width");
    expect(getComputedStyle(sidebar).transitionDuration).not.toBe("0s");
    await page.rerender({ style: still });
    expect(getComputedStyle(sidebar).transitionDuration).toBe("0s");
  });
});

describe("the entries of a sidebar that is a rail", () => {
  it("show their icons alone and keep their names, and are whole again once it is expanded", async () => {
    await show({ collapsed: true });
    const [entry, item] = [marked("entry-0"), part("nav-item")];
    const narrow = lengthOf("var(--ui-control-height)", part("sidebar-page"));
    expect(["collapsed" in item.dataset, entry.textContent.trim()]).toEqual([true, "Entry 0"]);
    expect(box(entry).width).toBeLessThanOrEqual(narrow);
    await userEvent.click(toggle());
    await expect.poll(() => "collapsed" in part("nav-item").dataset).toBe(false);
    await expect.poll(() => box(marked("entry-0")).width).toBeGreaterThan(narrow * 3);
  });
});
