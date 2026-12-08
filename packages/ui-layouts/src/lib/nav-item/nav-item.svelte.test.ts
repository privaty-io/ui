import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-svelte";
import type { Closed, NavPage, Pressed } from "../nav-list/nav-list.fixture.js";
import Nav from "../nav-list/nav-list.fixture.svelte";
import { box, marked, part, silence, tabStops } from "../testing/page.fixture.js";

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await userEvent.unhover(document.body);
});

const show = (given: NavPage = {}): ReturnType<typeof render> => render(Nav, given);
const item = (name: string): HTMLElement => marked(name).closest("li") ?? marked(name);
const label = (name: string): HTMLElement => part("nav-item.label", marked(name));
const said = (name: string): string | null => marked(name).getAttribute("aria-current");
const bubble = (): HTMLElement | null =>
  document.querySelector<HTMLElement>('[data-ui="tooltip"]:popover-open');
const shown = (): string => bubble()?.textContent.trim() ?? "";
const slow = { timeout: 4000 };
const middle = (rect: DOMRect): number => rect.left + rect.width / 2;

describe("a navigation item", () => {
  it("is a link with an href and a button without, and hands on what it is given", async () => {
    const press = vi.fn<Pressed>();
    await show({ onpress: press });
    const [link, button] = [marked("overview"), marked("sign-out")];
    expect([link.tagName, link.getAttribute("href"), link.dataset.ui]).toEqual([
      "A",
      "/app",
      "nav-item.link",
    ]);
    expect([button.tagName, button.getAttribute("type")]).toEqual(["BUTTON", "button"]);
    // `class` is the list item's, the rest and `ref` the link's.
    expect([item("overview").dataset.ui, item("overview").classList.contains("test-root")]).toEqual(
      ["nav-item", true],
    );
    expect(marked("ref").textContent.trim()).toBe("overview");
    await userEvent.click(button);
    expect(press).toHaveBeenCalledOnce();
    // One look for both: the same classes, and what differs is said by attributes.
    expect(link.className).toBe(button.className);
  });

  it("says page of the page itself, and true of a section and of what it is told", async () => {
    const page = await show({ path: "/app/inventory" });
    expect([said("inventory"), "current" in item("inventory").dataset]).toEqual(["page", true]);
    await page.rerender({ path: "/app/inventory/42" });
    expect(said("inventory")).toBe("true");
    await page.rerender({ path: "/app/inventory", forced: true, acting: true });
    expect([said("inventory"), said("orders"), said("sign-out")]).toEqual(["page", "true", "true"]);
    // Told that it is not, an item is out of the comparison: the next best is current.
    await page.rerender({ path: "/app/orders", forced: false });
    expect([said("orders"), said("overview"), "current" in item("orders").dataset]).toEqual([
      null,
      "true",
      false,
    ]);
  });
});

describe("an item that is disabled, and one in a drawer", () => {
  it("is dimmed, no link and no tab stop while it is disabled", async () => {
    await show({ off: true });
    const [link, button] = [marked("settings"), marked("sign-out")];
    expect([link.tagName, link.hasAttribute("href"), link.getAttribute("role")]).toEqual([
      "A",
      false,
      "link",
    ]);
    expect([link.getAttribute("aria-disabled"), getComputedStyle(link).opacity]).toEqual([
      "true",
      "0.5",
    ]);
    link.focus();
    expect([button.matches(":disabled"), document.activeElement === link]).toEqual([true, false]);
  });

  it("closes the drawer its list stands in as it is followed", async () => {
    const [close, press] = [vi.fn<Closed>(), vi.fn<Pressed>()];
    await show({ onclose: close, onpress: press });
    await userEvent.click(marked("inventory"));
    await userEvent.click(marked("sign-out"));
    expect([close.mock.calls.length, press.mock.calls.length]).toEqual([2, 1]);
    await userEvent.click(marked("settings"), { force: true });
    expect(close).toHaveBeenCalledTimes(2);
  });
});

describe("an item in a collapsed sidebar", () => {
  it("shows its icon alone, in the middle, and keeps its label as its name", async () => {
    await show({ collapsed: true });
    const [link, icon] = [marked("orders"), part("nav-item.icon", marked("orders"))];
    expect("collapsed" in item("orders").dataset).toBe(true);
    expect([label("orders").textContent.trim(), box(label("orders")).width <= 1]).toEqual([
      "Orders",
      true,
    ]);
    expect(getComputedStyle(part("nav-item.trailing", link)).display).toBe("none");
    expect(Math.abs(middle(box(icon)) - middle(box(link)))).toBeLessThan(1);
    // No room is kept beside the items for a scrollbar: the rail has them in its middle.
    expect(Math.abs(middle(box(link)) - middle(box(part("nav-list"))))).toBeLessThan(1);
    // The label is the name already: the tooltip adds nothing for assistive technology.
    expect([link.hasAttribute("aria-description"), link.hasAttribute("aria-label")]).toEqual([
      false,
      false,
    ]);
  });

  it("shows the label beside it for the pointer and for the keyboard, to the eye", async () => {
    await show({ collapsed: true });
    await userEvent.hover(marked("orders"));
    await expect.poll(shown, slow).toBe("Orders");
    await expect.poll(() => bubble()?.dataset.placement, slow).toMatch(/^right/u);
    expect(bubble()?.closest('[aria-hidden="true"]')).toBeInstanceOf(HTMLElement);
    await userEvent.keyboard("{Escape}");
    await expect.poll(bubble).toBeNull();
    await userEvent.unhover(marked("orders"));
    expect(await tabStops(1)).toEqual(["overview"]);
    await expect.poll(shown, slow).toBe("Overview");
  });
});

describe("an item without an icon in a collapsed sidebar", () => {
  it("stands the first character of its label in for an icon it has not got", async () => {
    const warned = vi.spyOn(console, "warn").mockImplementation(silence);
    await show({ collapsed: true, icons: false });
    const [text, link] = [label("inventory"), marked("inventory")];
    expect("initial" in item("inventory").dataset).toBe(true);
    expect([getComputedStyle(text).fontSize, text.textContent.trim()]).toEqual([
      "0px",
      "Inventory",
    ]);
    // One letter wide, and in the middle of the item.
    expect(box(text).width).toBeGreaterThan(2);
    expect(box(text).width).toBeLessThan(20);
    expect(Math.abs(middle(box(text)) - middle(box(link)))).toBeLessThan(1);
    await expect
      .poll(() => warned.mock.calls.some((call) => /NavItem: no icon/u.test(String(call.at(0)))))
      .toBe(true);
  });
});

describe("a label too long for its list", () => {
  it("is cut, and the link shows the rest with no stop of its own", async () => {
    await show({ long: true, box: "w-40" });
    const text = label("inventory");
    expect(text.scrollWidth).toBeGreaterThan(text.clientWidth);
    expect(box(marked("inventory")).width).toBe(box(marked("overview")).width);
    expect(text.hasAttribute("tabindex")).toBe(false);
    await userEvent.hover(marked("inventory"));
    await expect.poll(shown, slow).toBe("Inventory of everything that is kept in the cellar");
  });
});

describe("what a navigation item warns of", () => {
  it("an item that goes nowhere, and the root of the site compared as a prefix", async () => {
    const warned = vi.spyOn(console, "warn").mockImplementation(silence);
    await show({ stray: true, path: "/app" });
    const all = (): string => warned.mock.calls.map((call) => String(call.at(0))).join("\n");
    await expect.poll(all).toMatch(/NavItem: no href and no onclick/u);
    expect(all()).toMatch(/NavItem: the href "\/" is the root of the site/u);
    // The root is current at the root alone, whichever way it is compared.
    expect(said("root")).toBeNull();
  });
});
