import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-svelte";
import {
  box,
  desk,
  focused,
  lengthOf,
  marked,
  part,
  phone,
  pointerAway,
  px,
  ringed,
  still,
} from "../testing/page.fixture.js";
import type { ListDetailPagePage, Opened } from "./list-detail-page.fixture.js";
import Page from "./list-detail-page.fixture.svelte";

beforeEach(phone);
afterEach(async () => {
  cleanup();
  await pointerAway();
  vi.restoreAllMocks();
  await desk();
});

const [list, detail] = [
  (): HTMLElement => part("list-detail-page.list"),
  (): HTMLElement => part("list-detail-page.detail"),
];
const back = (): HTMLElement => part("list-detail-page.back");
const moves = (pane: Element): string => getComputedStyle(pane).transitionProperty;
const state = (): string => marked("state").textContent.trim();
const seen = (element: Element): boolean => getComputedStyle(element).visibility === "visible";
const views = (): boolean[] => [seen(list()), list().inert, seen(detail()), detail().inert];

// A viewport that has just changed is known to the page a frame later: a pane says so by
// taking no input.
async function show(given: ListDetailPagePage = {}): Promise<ReturnType<typeof render>> {
  const page = await render(Page, { style: still, ...given });
  await expect.poll(() => list().inert || detail().inert).toBe(true);
  return page;
}

describe("a list and a detail on a compact viewport", () => {
  it("shows the list alone while nothing is open, and the detail alone over it while something is", async () => {
    await show();
    expect(views()).toEqual([true, false, false, true]);
    expect([box(list()).width, box(list()).left]).toEqual([390, 0]);
    await userEvent.click(marked("entry-1"));
    await expect.poll(views).toEqual([false, true, true, false]);
    expect([box(detail()).width, Math.round(box(detail()).left), box(detail()).height]).toEqual([
      390, 0, 384,
    ]);
    expect(document.documentElement.scrollWidth).toBe(390);
  });

  it("has a way back at the top of the detail, before its title or on a row of its own", async () => {
    const page = await show({ open: true, titled: true });
    const title = part("tile-header.title", detail());
    expect([back().tagName, back().getAttribute("aria-label")]).toEqual(["BUTTON", "Back to list"]);
    expect(box(back()).right).toBeLessThanOrEqual(box(title).left);
    expect(box(back()).top).toBeLessThan(box(title).bottom);
    await page.rerender({ open: true, titled: false });
    expect(box(marked("chosen")).top).toBeGreaterThanOrEqual(box(back()).bottom);
  });

  it.for(["list-detail-page.back", "done"])(
    "goes back by %s, and says that the user did",
    async (name) => {
      const changed = vi.fn<Opened>();
      await show({ open: true, onopenchange: changed });
      await userEvent.click(name === "done" ? marked(name) : part(name));
      await expect.poll(views).toEqual([true, false, false, true]);
      expect([state(), changed.mock.calls]).toEqual(["closed", [[false, { reason: "back" }]]]);
    },
  );

  it("stays where it is for a page that refuses, and says nothing", async () => {
    const changed = vi.fn<Opened>();
    await show({ open: true, refuse: true, onopenchange: changed });
    await userEvent.click(back());
    expect([state(), views(), changed.mock.calls.length]).toEqual([
      "open",
      [false, true, true, false],
      0,
    ]);
  });
});

describe("the way back of a detail on a compact viewport", () => {
  it("is a link where the page says where back is", async () => {
    await show({ open: true, backHref: "/orders" });
    expect([
      back().tagName,
      back().getAttribute("href"),
      back().getAttribute("aria-label"),
    ]).toEqual(["A", "/orders", "Back to list"]);
  });
});

describe("a visit to a detail on a compact viewport", () => {
  // With its motion: a pane that is still out of sight as the focus is given takes none.
  it("takes the focus to the detail, and back to the entry it came from", async () => {
    await show({ titled: true, style: "" });
    await userEvent.click(marked("entry-1"));
    await expect.poll(focused).toBe("list-detail-page.detail");
    await userEvent.click(back());
    await expect.poll(focused).toBe("entry-1");
    expect(detail().hasAttribute("tabindex")).toBe(false);
  });

  it("gives the focus to the list where the entry is gone", async () => {
    const page = await show({ entries: 3 });
    await userEvent.click(marked("entry-2"));
    await expect.poll(focused).toBe("list-detail-page.detail");
    // A fixture takes every prop anew: the detail stays open by being asked for.
    await page.rerender({ entries: 2, open: true });
    await userEvent.click(back());
    await expect.poll(focused).toBe("list-detail-page.list");
  });

  it("keeps the list where it was scrolled to", async () => {
    await show({ entries: 30 });
    list().scrollTop = 240;
    marked("entry-9").click();
    await expect.poll(() => seen(detail())).toBe(true);
    back().click();
    await expect.poll(() => seen(list())).toBe(true);
    expect(list().scrollTop).toBe(240);
  });
});

describe("what stands out of a list and a detail on a compact viewport", () => {
  it("is clipped by the page: the detail that waits beside it makes nothing wider", async () => {
    await show();
    const around = part("list-detail-page").parentElement;
    expect(box(detail()).left).toBeGreaterThanOrEqual(box(list()).right);
    expect(around?.scrollWidth).toBe(around?.clientWidth);
  });

  it("draws the ring of a pane inside it, where the page does not clip it", async () => {
    await show({ open: true });
    const width = lengthOf("var(--ui-focus-width)", detail());
    expect(width).toBeGreaterThan(0);
    expect([list(), detail()].map((pane) => px(getComputedStyle(pane).outlineOffset))).toEqual([
      -width,
      -width,
    ]);
  });
});

describe("the ring of a pane that is given the focus", () => {
  it("shows after a key", async () => {
    await show();
    marked("entry-1").focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => document.activeElement).toBe(detail());
    expect(ringed(detail())).toBe(true);
  });

  it("does not show after a press, where a browser would hand on the ring of the entry", async () => {
    await show();
    // The entry shows a ring, which a browser hands on to what a script focuses next. The
    // press is made here: Safari gives the focus to nothing for a tap, and no test browser
    // does that.
    marked("entry-1").focus({ focusVisible: true });
    window.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    marked("entry-1").click();
    await expect.poll(() => document.activeElement).toBe(detail());
    expect(ringed(detail())).toBe(false);
  });
});

describe("a list and a detail as the viewport changes", () => {
  it("never changes what is open as the viewport changes", async () => {
    const changed = vi.fn<Opened>();
    await show({ open: true, onopenchange: changed });
    await desk();
    await expect
      .poll(() => [seen(list()), seen(detail()), list().inert])
      .toEqual([true, true, false]);
    await phone();
    await expect.poll(views).toEqual([false, true, true, false]);
    expect([state(), changed.mock.calls.length]).toEqual(["open", 0]);
  });

  it("hands the focus to the pane that stays, when a compact viewport hides the one that had it", async () => {
    await show({ open: true });
    await desk();
    await expect.poll(() => list().inert).toBe(false);
    marked("entry-1").focus();
    await phone();
    await expect.poll(views).toEqual([false, true, true, false]);
    await expect.poll(() => document.activeElement).toBe(detail());
  });

  it("slides in the time of a motion token, out of sight at the end and into sight at once", async () => {
    const page = await show({ style: "" });
    expect([moves(detail()), moves(list()), getComputedStyle(detail()).translate]).toEqual([
      "translate, visibility",
      "translate",
      "100%",
    ]);
    expect(getComputedStyle(detail()).transitionDuration).not.toBe("0s");
    await page.rerender({ style: still, open: true });
    await expect.poll(views).toEqual([false, true, true, false]);
    expect([moves(detail()), moves(list())]).toEqual(["translate", "visibility"]);
    expect(getComputedStyle(detail()).transitionDuration).toBe("0s");
  });
});
