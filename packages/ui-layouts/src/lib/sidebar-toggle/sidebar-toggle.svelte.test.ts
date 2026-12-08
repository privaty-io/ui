import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-svelte";
import type { SidebarPagePage } from "../sidebar-page/sidebar-page.fixture.js";
import Page from "../sidebar-page/sidebar-page.fixture.svelte";
import { desk, marked, part, phone, pointerAway, silence, still } from "../testing/page.fixture.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
  vi.restoreAllMocks();
  await desk();
});

const show = (given: SidebarPagePage = {}): ReturnType<typeof render> =>
  render(Page, { style: still, ...given });
const shown = (element: Element): boolean => getComputedStyle(element).display !== "none";
const icons = (toggle: Element): boolean[] =>
  [...toggle.querySelectorAll("svg")].map((icon) => shown(icon));
const says = (toggle: Element): (string | null)[] => [
  toggle.getAttribute("aria-label"),
  toggle.getAttribute("aria-expanded"),
];

const turned = (): string | undefined => {
  const picture = part("sidebar-page.toggle").querySelector("svg");
  return picture ? getComputedStyle(picture).scale : undefined;
};

describe("the picture of a sidebar toggle", () => {
  it("is turned over for a sidebar that stands on the right", async () => {
    await show();
    expect(turned()).toBe("none");
    cleanup();
    await show({ side: "right" });
    expect(turned()).toBe("-1 1");
  });
});

describe("a sidebar toggle that is pressed", () => {
  // Safari focuses nothing for a press on a button, and the drawer gives the focus back to
  // what had it. A press by script focuses nothing in any browser.
  it("takes the focus, where the browser gave it to nothing", async () => {
    await show();
    const toggle = part("sidebar-page.toggle");
    marked("inside").focus();
    toggle.click();
    await expect.poll(() => document.activeElement).toBe(toggle);
    expect("collapsed" in part("sidebar-page").dataset).toBe(true);
  });
});

describe("a sidebar toggle", () => {
  it("renders nothing outside a page with a sidebar, and says so", async () => {
    const said = vi.spyOn(console, "warn").mockImplementation(silence);
    await show({ stray: true });
    expect(document.querySelector('[data-test="stray"]')).toBeNull();
    const messages = said.mock.calls.map((call) => String(call.at(0)));
    expect(
      messages.filter((message) => message.includes("SidebarToggle: it stands in no")),
    ).toHaveLength(1);
  });

  it("stays in step with every other toggle of its page", async () => {
    await show({ own: "always", inner: true });
    const all = [part("sidebar-page.toggle"), marked("own"), marked("inner")];
    expect(all.map((toggle) => says(toggle))).toEqual(
      all.map(() => ["Collapse navigation", "true"]),
    );
    await userEvent.click(marked("own"));
    expect(all.map((toggle) => says(toggle))).toEqual(
      all.map(() => ["Expand navigation", "false"]),
    );
    expect("collapsed" in part("sidebar-page").dataset).toBe(true);
    expect(document.activeElement).toBe(marked("own"));
  });

  it("is an icon button, and takes what one takes", async () => {
    await show({ named: "Navigation" });
    const [built, named] = [part("sidebar-page.toggle"), marked("named")];
    expect([built.tagName, built.getAttribute("type"), built.dataset.variant]).toEqual([
      "BUTTON",
      "button",
      "ghost",
    ]);
    expect([named.dataset.variant, named.dataset.size, named.dataset.ui]).toEqual([
      "secondary",
      "sm",
      "sidebar-toggle",
    ]);
    expect(says(named)).toEqual(["Navigation", "true"]);
    await userEvent.click(named);
    expect(says(named)).toEqual(["Navigation", "false"]);
  });
});

describe("the viewports a sidebar toggle is shown on", () => {
  it("are all of them by default, with the icon that fits each", async () => {
    await show({ own: "always" });
    const own = marked("own");
    expect([shown(own), own.dataset.showOn, icons(own)]).toEqual([true, "always", [true, false]]);
    await phone();
    await expect.poll(() => icons(own)).toEqual([false, true]);
    await expect.poll(() => says(own)).toEqual(["Open navigation", "false"]);
    expect(shown(own)).toBe(true);
  });

  it.for([
    ["compact", false, true],
    ["wide", true, false],
  ] as const)("are what `%s` says, by a style", async ([showOn, onDesk, onPhone]) => {
    await show({ own: showOn });
    const own = marked("own");
    expect([own.dataset.showOn, shown(own)]).toEqual([showOn, onDesk]);
    await phone();
    expect(shown(own)).toBe(onPhone);
  });

  it("are the compact one alone on a page whose sidebar is never a rail", async () => {
    await show({ collapsible: false, own: "always" });
    const own = marked("own");
    expect([own.dataset.showOn, shown(own), says(own)]).toEqual([
      "compact",
      false,
      ["Open navigation", "false"],
    ]);
    cleanup();
    await show({ collapsible: false, own: "wide" });
    expect(document.querySelector('[data-test="own"]')).toBeNull();
  });
});
