import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-svelte";
import {
  box,
  desk,
  focused,
  marked,
  part,
  parts,
  phone,
  pointerAway,
  px,
  still,
} from "../testing/page.fixture.js";
import type { Opened, SidebarPagePage } from "./sidebar-page.fixture.js";
import Page from "./sidebar-page.fixture.svelte";

beforeEach(phone);
afterEach(async () => {
  cleanup();
  await pointerAway();
  vi.restoreAllMocks();
  await desk();
});

const state = (): string => marked("state").textContent.trim();
const gone = (name: string): boolean => document.querySelector(`[data-ui="${name}"]`) === null;
const drawer = (): HTMLElement => part("sidebar-page.drawer");
const shown = (element: Element): boolean => getComputedStyle(element).display !== "none";
// The toggle a compact viewport shows: the bar's, or the page's own where there is no bar.
const opener = (): HTMLElement => {
  const found = parts("sidebar-toggle", part("sidebar-page")).find((toggle) => shown(toggle));
  if (!found) throw new Error("no toggle is shown");
  return found;
};

// A viewport that has just changed is known to the page a frame later.
async function show(given: SidebarPagePage = {}): Promise<ReturnType<typeof render>> {
  const page = await render(Page, { style: still, ...given });
  await expect.poll(() => gone("sidebar-page.sidebar")).toBe(true);
  return page;
}

async function open(given: SidebarPagePage = {}): Promise<ReturnType<typeof vi.fn<Opened>>> {
  const changed = vi.fn<Opened>();
  await show({ onopenchange: changed, ...given });
  await userEvent.click(opener());
  await expect.poll(() => gone("sidebar-page.drawer")).toBe(false);
  return changed;
}

describe("a page with a sidebar on a compact viewport", () => {
  it("has its sidebar out of the flow, and a bar with the toggle over the main area", async () => {
    await show();
    const [page, bar, main] = [
      part("sidebar-page"),
      part("sidebar-page.bar"),
      part("sidebar-page.main"),
    ];
    expect([box(bar).width, box(main).width]).toEqual([390, 390]);
    expect(Math.round(box(main).top - box(bar).bottom)).toBe(
      Math.round(px(getComputedStyle(page).rowGap)),
    );
    expect(Math.round(box(main).bottom)).toBe(Math.round(box(page).bottom));
    expect(bar.contains(marked("section"))).toBe(true);
    expect(gone("sidebar-page.drawer")).toBe(true);
  });

  it("has a toggle that says what it opens, with the icon of a menu", async () => {
    await show();
    const button = opener();
    expect([button.getAttribute("aria-label"), button.getAttribute("aria-expanded")]).toEqual([
      "Open navigation",
      "false",
    ]);
    expect([button.hasAttribute("aria-controls"), button.dataset.showOn]).toEqual([
      false,
      "compact",
    ]);
    expect([...button.querySelectorAll("svg")].map((icon) => shown(icon))).toEqual([false, true]);
  });
});

describe("the toggle of a sidebar on a compact viewport", () => {
  it("opens the sidebar in a drawer on its side, as it is when it is no rail", async () => {
    const changed = await open({ collapsed: true });
    expect([drawer().getAttribute("role"), drawer().getAttribute("aria-label")]).toEqual([
      "dialog",
      "Navigation",
    ]);
    expect([drawer().dataset.side, Math.round(box(drawer()).left)]).toEqual(["left", 0]);
    expect(marked("brand", drawer()).textContent.trim()).toBe("Cellar drawer");
    expect("collapsed" in marked("entry-0").closest("li")!.dataset).toBe(false);
    expect([state(), changed.mock.calls]).toEqual(["rail open", [[true, { reason: "trigger" }]]]);
    expect([
      opener().getAttribute("aria-expanded"),
      opener().getAttribute("aria-controls"),
    ]).toEqual(["true", drawer().id]);
  });

  it("opens it on the right for a sidebar that stands there", async () => {
    await open({ side: "right" });
    expect(drawer().dataset.side).toBe("right");
    expect(Math.round(box(drawer()).right)).toBe(390);
  });
});

describe("the drawer of a sidebar", () => {
  it("starts at the entry of the page that is shown, and at the first without one", async () => {
    await open({ path: "/app/1" });
    await expect.poll(focused).toBe("entry-1");
    cleanup();
    await open();
    await expect.poll(focused).toBe("entry-0");
  });

  const causes: [string, () => Promise<void>][] = [
    ["escape", () => userEvent.keyboard("{Escape}")],
    [
      "outside-press",
      () => userEvent.click(part("drawer.backdrop"), { position: { x: 380, y: 300 } }),
    ],
    ["close-button", () => userEvent.click(part("drawer.close"))],
    ["select", () => userEvent.click(marked("entry-2"))],
    ["trigger", () => userEvent.click(part("sidebar-toggle", drawer()))],
  ];

  it.for(causes)(
    "closes for %s, says why and gives the focus back to the toggle",
    async ([reason, act]) => {
      const changed = await open({ inner: reason === "trigger" });
      await act();
      await expect.poll(() => gone("sidebar-page.drawer")).toBe(true);
      expect([state(), changed.mock.calls.at(-1)]).toEqual(["wide closed", [false, { reason }]]);
      expect(focused()).toBe("sidebar-toggle");
    },
  );
});

describe("what a drawer of a sidebar holds", () => {
  it("stays open where the page refuses, and says nothing", async () => {
    const changed = await open({ refuse: true });
    await userEvent.keyboard("{Escape}");
    await userEvent.click(marked("entry-1"));
    expect([gone("sidebar-page.drawer"), state(), changed.mock.calls.length]).toEqual([
      false,
      "wide open",
      1,
    ]);
  });

  it("scrolls as a whole, with what follows a short list at its bottom", async () => {
    await open({ entries: 2 });
    const body = part("drawer.body", drawer());
    const inner = box(body).bottom - px(getComputedStyle(body).paddingBottom);
    expect(Math.abs(box(marked("after")).bottom - inner)).toBeLessThan(1);
    cleanup();
    await open({ entries: 40 });
    const long = part("drawer.body", drawer());
    expect(long.scrollHeight).toBeGreaterThan(long.clientHeight);
  });
});
