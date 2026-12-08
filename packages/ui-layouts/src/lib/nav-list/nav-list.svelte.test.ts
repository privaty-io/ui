import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import {
  box,
  lengthOf,
  marked,
  part,
  parts,
  px,
  ringed,
  silence,
  tabStops,
} from "../testing/page.fixture.js";
import Nav from "./nav-list.fixture.svelte";
import type { NavPage } from "./nav-list.fixture.js";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const show = (given: NavPage = {}): ReturnType<typeof render> => render(Nav, given);
const links = (): HTMLElement[] => parts("nav-item.link", part("nav-list"));
const tops = (): number[] => links().map((link) => Math.round(box(link).top));
/** The entries that say they are current, each with what it says. */
const current = (): string[] =>
  links()
    .filter((link) => link.hasAttribute("aria-current"))
    .map((link) => `${link.dataset.test ?? ""}:${link.getAttribute("aria-current") ?? ""}`);

const line = (name: string): CSSStyleDeclaration => getComputedStyle(marked(name), "::before");
const warned = (spy: { mock: { calls: unknown[][] } }): number =>
  spy.mock.calls.filter((call) => /more than one navigation landmark/u.test(String(call.at(0))))
    .length;

function inView(item: Element, scroller: Element): boolean {
  const [inner, outer] = [box(item), box(scroller)];
  return (
    inner.left >= outer.left - 1 &&
    inner.right <= outer.right + 1 &&
    inner.top >= outer.top - 1 &&
    inner.bottom <= outer.bottom + 1
  );
}

describe("a navigation list", () => {
  it("is a navigation landmark that holds a list of its items, in a column", async () => {
    await show();
    const [nav, list] = [part("nav-list"), part("nav-list.list")];
    expect([nav.tagName, nav.getAttribute("aria-label"), nav.dataset.orientation]).toEqual([
      "NAV",
      "Back office",
      "vertical",
    ]);
    expect([list.tagName, list.children.length, nav.dataset.variant]).toEqual(["UL", 5, "ghost"]);
    expect(part("nav-list.scroller").contains(list)).toBe(true);
    expect(new Set(tops()).size).toBe(5);
    expect(links().map((link) => Math.round(box(link).width))).toEqual(
      links().map(() => Math.round(box(list).width)),
    );
    // Its first run through the items has drawn nothing.
    expect(nav.querySelector("ul[hidden]")?.children).toHaveLength(0);
  });

  it("lies in a row inside a header, and the way it is told anywhere", async () => {
    const page = await show({ header: true });
    expect(part("nav-list").dataset.orientation).toBe("horizontal");
    expect(new Set(tops()).size).toBe(1);
    await page.rerender({ header: true, orientation: "vertical" });
    expect(part("nav-list").dataset.orientation).toBe("vertical");
    await page.rerender({ header: false, orientation: "horizontal" });
    expect([part("nav-list").dataset.orientation, new Set(tops()).size]).toEqual(["horizontal", 1]);
  });

  it("stops the keyboard at every entry in turn, and at none that is disabled", async () => {
    await show();
    expect(await tabStops(4)).toEqual(["overview", "inventory", "orders", "sign-out"]);
    // The ring is drawn inside an entry: the list scrolls, and would cut one that stands out.
    const ring = getComputedStyle(marked("sign-out"));
    expect([px(ring.outlineOffset) < 0, ringed(marked("sign-out"))]).toEqual([true, true]);
  });
});

describe("the current entry of a list", () => {
  it("is the most specific of those that match, and follows the path as it is", async () => {
    const page = await show({ path: "/app/inventory/42", groups: true });
    expect(current()).toEqual(["inventory:true"]);
    const link = marked("inventory");
    await page.rerender({ path: "/app", groups: true });
    expect(current()).toEqual(["overview:page"]);
    expect(marked("inventory")).toBe(link);
    await page.rerender({ path: "/app/users/roles", groups: true });
    expect(current()).toEqual(["roles:page"]);
    await page.rerender({ path: "/app/users/7", groups: true });
    expect(current()).toEqual(["users:true"]);
    await page.rerender({ path: "/elsewhere", groups: true });
    expect(current()).toEqual([]);
  });

  it("is told by the list in the place of what stands around it", async () => {
    const page = await show({ around: "/app/orders" });
    expect(current()).toEqual(["orders:page"]);
    await page.rerender({ around: "/app/orders", path: "/app/inventory" });
    expect(current()).toEqual(["inventory:page"]);
  });
});

describe("a list that does not fit", () => {
  it("scrolls sideways in a row, marks the edge with more, and shows the current", async () => {
    const page = await show({ orientation: "horizontal", extra: 8, path: "/app/more-7" });
    const scroller = part("nav-list.scroller");
    expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
    expect([new Set(tops()).size, getComputedStyle(scroller).scrollbarWidth]).toEqual([1, "none"]);
    await expect.poll(() => inView(marked("more-7"), scroller)).toBe(true);
    await expect.poll(() => "overflowLeft" in scroller.dataset).toBe(true);
    // Clear of the fade at the edge it was brought in from.
    const fade = lengthOf("var(--ui-scroll-area-shadow-size, 1.5rem)", scroller);
    expect(box(scroller).right - box(marked("more-7")).right).toBeGreaterThanOrEqual(fade - 1);
    await page.rerender({ orientation: "horizontal", extra: 8, path: "/app" });
    await expect.poll(() => inView(marked("overview"), scroller)).toBe(true);
    await expect.poll(() => "overflowRight" in scroller.dataset).toBe(true);
  });

  it("scrolls inside a box with a height in a column, and shows the current", async () => {
    await show({ box: "flex h-40 w-64 flex-col", extra: 12, path: "/app/more-11" });
    const scroller = part("nav-list.scroller");
    expect(box(part("nav-list")).height).toBe(160);
    expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
    await expect.poll(() => inView(marked("more-11"), scroller)).toBe(true);
  });
});

describe("how a list looks", () => {
  it("washes the current entry of a ghost list, in a heavier weight", async () => {
    await show({ path: "/app/inventory" });
    const [on, off] = [getComputedStyle(marked("inventory")), getComputedStyle(marked("orders"))];
    expect(off.backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(on.backgroundColor).not.toBe(off.backgroundColor);
    expect(Number(on.fontWeight)).toBeGreaterThan(Number(off.fontWeight));
    expect(line("inventory").display).toBe("none");
  });

  it("draws a line for the current entry of an underlined list, along the list", async () => {
    const page = await show({ path: "/app/inventory", variant: "underline" });
    expect([line("inventory").display, line("inventory").width, line("orders").display]).toEqual([
      "block",
      "2px",
      "none",
    ]);
    expect(getComputedStyle(marked("inventory")).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(getComputedStyle(part("nav-list.list")).borderInlineEndWidth).not.toBe("0px");
    await page.rerender({
      path: "/app/inventory",
      variant: "underline",
      orientation: "horizontal",
    });
    expect([line("inventory").display, line("inventory").height]).toEqual(["block", "2px"]);
    expect(getComputedStyle(part("nav-list.list")).borderBottomWidth).not.toBe("0px");
  });

  it("takes the height of its entries from its size, and is taller under a finger", async () => {
    const page = await show({ size: "sm" });
    const link = marked("overview");
    expect(box(link).height).toBe(lengthOf("var(--ui-control-height-sm)"));
    await page.rerender({});
    expect(box(link).height).toBe(lengthOf("var(--ui-control-height)", link));
    // No test browser has a finger: the class is there.
    expect(link.className).toContain("pointer-coarse:min-h-ui-hit");
  });
});

describe("two navigation landmarks", () => {
  it("warn where they have one name or none, and not where each has its own", async () => {
    const said = vi.spyOn(console, "warn").mockImplementation(silence);
    const page = await show({ second: "Account" });
    // A warning for the names would have come by the time the one for these has.
    await page.rerender({ second: "Back office" });
    await expect.poll(() => warned(said)).toBe(2);
    expect(said.mock.calls.map((call) => String(call.at(0))).join("\n")).toMatch(
      /named "Back office"/u,
    );
  });
});
