import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-svelte";
import {
  desk,
  focused,
  marked,
  part,
  phone,
  pointerAway,
  silence,
  still,
} from "../testing/page.fixture.js";
import type { SidebarPagePage } from "./sidebar-page.fixture.js";
import Page from "./sidebar-page.fixture.svelte";

beforeEach(phone);
afterEach(async () => {
  cleanup();
  await pointerAway();
  vi.restoreAllMocks();
  await desk();
});

const gone = (name: string): boolean => document.querySelector(`[data-ui="${name}"]`) === null;
const state = (): string => marked("state").textContent.trim();
const unreachable = /SidebarPage: no compact bar and no SidebarToggle inside/u;

// A viewport that has just changed is known to the page a frame later.
async function show(given: SidebarPagePage = {}): Promise<ReturnType<typeof render>> {
  const shown = await render(Page, { style: still, ...given });
  await expect.poll(() => gone("sidebar-page.sidebar")).toBe(true);
  return shown;
}

function warnings(): () => string[] {
  const said = vi.spyOn(console, "warn").mockImplementation(silence);
  return () => said.mock.calls.map((call) => String(call.at(0)));
}

describe("the way to a sidebar on a compact viewport", () => {
  it("is a toggle of the page's own where there is no bar", async () => {
    const said = warnings();
    await show({ compactBar: false, own: "compact" });
    expect(gone("sidebar-page.bar")).toBe(true);
    expect(marked("own").getAttribute("aria-label")).toBe("Open navigation");
    await userEvent.click(marked("own"));
    await expect.poll(() => gone("sidebar-page.drawer")).toBe(false);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => gone("sidebar-page.drawer")).toBe(true);
    expect(focused()).toBe("own");
    expect(said().filter((message) => unreachable.test(message))).toEqual([]);
  });

  it("is missed in a warning where there is neither", async () => {
    const said = warnings();
    await show({ compactBar: false });
    await expect.poll(() => said().filter((message) => unreachable.test(message)).length).toBe(1);
  });

  it("is the sidebar itself again once the viewport has grown, and the drawer is closed", async () => {
    await show({ collapsed: true });
    await userEvent.click(part("sidebar-toggle", part("sidebar-page.bar")));
    await expect.poll(() => gone("sidebar-page.drawer")).toBe(false);
    expect(state()).toBe("rail open");
    await desk();
    await expect.poll(() => gone("sidebar-page.drawer")).toBe(true);
    expect([gone("sidebar-page.sidebar"), gone("sidebar-page.bar"), state()]).toEqual([
      false,
      true,
      "rail closed",
    ]);
    expect("collapsed" in part("sidebar-page").dataset).toBe(true);
    expect(document.querySelectorAll('[data-test="brand"]').length).toBe(1);
  });
});

describe("the focus, as the viewport changes the arrangement", () => {
  it("goes from the drawer to the sidebar that takes its place, and no landmark is doubled", async () => {
    const said = warnings();
    await show({ path: "/app/2" });
    await userEvent.click(part("sidebar-toggle", part("sidebar-page.bar")));
    await expect.poll(focused).toBe("entry-2");
    await desk();
    await expect.poll(() => gone("sidebar-page.drawer")).toBe(true);
    expect(focused()).toBe("entry-2");
    expect(part("sidebar-page.sidebar").contains(document.activeElement)).toBe(true);
    expect(said().filter((message) => message.includes("navigation landmark"))).toEqual([]);
  });

  it("goes from the sidebar to the toggle that opens it, once the viewport is compact", async () => {
    await desk();
    await render(Page, { style: still });
    await expect.poll(() => gone("sidebar-page.bar")).toBe(true);
    marked("entry-1").focus();
    await phone();
    await expect.poll(() => gone("sidebar-page.sidebar")).toBe(true);
    expect(document.activeElement).toBe(part("sidebar-toggle", part("sidebar-page.bar")));
  });

  it("is left where it is when the sidebar did not hold it", async () => {
    await desk();
    await render(Page, { style: still });
    await expect.poll(() => gone("sidebar-page.bar")).toBe(true);
    marked("inside").focus();
    await phone();
    await expect.poll(() => gone("sidebar-page.sidebar")).toBe(true);
    expect(focused()).toBe("inside");
  });
});

describe("the width under which a page with a sidebar is compact", () => {
  // The style and the script go by one token of core's. A toggle for compact viewports is
  // shown by a style, and the bar is rendered by the script.
  it.for([
    [639, true],
    [640, false],
  ] as const)(
    "is the same for the style and for the script, at %i pixels",
    async ([width, compact]) => {
      await page.viewport(width, 700);
      await render(Page, { style: still, own: "compact" });
      await expect.poll(() => gone("sidebar-page.sidebar")).toBe(compact);
      await expect.poll(() => gone("sidebar-page.bar")).toBe(!compact);
      expect(getComputedStyle(marked("own")).display === "none").toBe(!compact);
    },
  );
});
