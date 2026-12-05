import type { ComponentProps } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { dialogPage } from "../dialog/dialog.fixture.js";
import DrawerPage from "../drawer/drawer.fixture.svelte";
import { sheetPage } from "../sheet/sheet.fixture.js";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { countFromVisual, fakeViewport } from "./keyboard.fixture.js";

afterEach(async () => {
  cleanup();
  vi.unstubAllGlobals();
  await pointerAway();
});

function one(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Nothing matches ${selector}`);
  return element;
}

function touch(element: Element): string {
  return getComputedStyle(element).touchAction;
}

async function drawer(props: ComponentProps<typeof DrawerPage>): Promise<HTMLElement> {
  await render(DrawerPage, props);
  await userEvent.click(one('[data-test="trigger"]'));
  await expect.poll(() => one('[data-ui="drawer"]').matches(":popover-open")).toBe(true);
  return one('[data-ui="drawer"]');
}

// The test page is 700 tall. The keyboard leaves 400 of it, and the browser pans by 120.
describe("a Sheet and an on-screen keyboard", () => {
  it("stands on the end of what can be seen, wherever the browser has panned to", async () => {
    const view = fakeViewport();
    const page = await sheetPage({ content: "long" });
    expect(page.surface().getBoundingClientRect().bottom).toBe(700);
    view.resize(400);
    const box = page.surface().getBoundingClientRect();
    expect([box.bottom, box.top]).toEqual([400, 0]);
    view.pan(120);
    expect(page.surface().getBoundingClientRect().bottom).toBe(520);
    view.resize(700, 0);
    expect(page.surface().getBoundingClientRect().bottom).toBe(700);
  });

  it("goes on below its edge in its own color, and is no taller for it", async () => {
    fakeViewport().resize(400);
    const page = await sheetPage();
    const surface = page.surface();
    const under = getComputedStyle(surface, "::after");
    const { height } = surface.getBoundingClientRect();
    expect(surface.offsetHeight).toBe(Math.round(height));
    expect([under.position, under.height, under.pointerEvents]).toEqual([
      "absolute",
      "700px",
      "none",
    ]);
    expect(Math.round(Number(under.top.slice(0, -2)))).toBe(surface.clientHeight);
    expect(under.backgroundColor).toBe(getComputedStyle(surface).backgroundColor);
    // Not something to scroll down to: a popover scrolls by the browser's own styles.
    const style = getComputedStyle(surface);
    expect([style.overflowX, style.overflowY]).toEqual(["visible", "visible"]);
  });
});

describe("a Drawer and an on-screen keyboard", () => {
  it.for(["right", "left", "bottom"] as const)(
    "at the %s ends where the keyboard begins, and goes on under it",
    async (side) => {
      const view = fakeViewport();
      const panel = await drawer({ drawer: { side } });
      view.resize(400, 120);
      const box = panel.getBoundingClientRect();
      expect(box.bottom).toBe(520);
      expect(box.top).toBeGreaterThanOrEqual(120);
      expect(getComputedStyle(panel, "::after").height).toBe("700px");
    },
  );

  it("at the top starts where what can be seen starts", async () => {
    const view = fakeViewport();
    const panel = await drawer({ drawer: { side: "top" } });
    view.resize(400, 120);
    const box = panel.getBoundingClientRect();
    expect(box.top).toBe(120);
    expect(box.bottom).toBeLessThanOrEqual(520);
    expect(getComputedStyle(panel, "::after").content).toBe("none");
  });
});

describe("a Dialog and an on-screen keyboard", () => {
  it("is in the middle of the room above it, wherever the browser has panned to", async () => {
    const view = fakeViewport();
    const page = await dialogPage({ initial: true });
    await expect.poll(() => page.surfaces()).toHaveLength(1);
    const surface = one('[data-ui="dialog"]');
    const middle = (): number => {
      const box = surface.getBoundingClientRect();
      return Math.round((box.top + box.bottom) / 2);
    };
    expect(middle()).toBe(350);
    view.resize(400);
    expect(middle()).toBe(200);
    view.pan(120);
    expect(middle()).toBe(320);
    // The veil is still over the whole page: the room is its padding.
    const veil = one('[data-ui="dialog.backdrop"]').getBoundingClientRect();
    expect([veil.top, veil.height]).toEqual([0, 700]);
  });

  it("is no smaller for it: it scrolls as a whole, to a margin above the keyboard", async () => {
    const view = fakeViewport();
    const page = await dialogPage({ initial: true, content: "long" });
    await expect.poll(() => page.surfaces()).toHaveLength(1);
    const surface = one('[data-ui="dialog"]');
    const veil = one('[data-ui="dialog.backdrop"]');
    const { height } = surface.getBoundingClientRect();
    view.resize(400, 120);
    const box = surface.getBoundingClientRect();
    expect([box.top, box.height]).toEqual([136, height]);
    veil.scrollTop = veil.scrollHeight;
    expect(Math.round(surface.getBoundingClientRect().bottom)).toBe(520 - 16);
  });

  it("has something standing in its room below, which is what makes the room scroll", async () => {
    // Safari on iOS counts no end padding of a flex box into what the box scrolls, which no
    // test browser shows: a dialog that fits the screen stood behind the keyboard for good.
    const view = fakeViewport();
    const page = await dialogPage({ initial: true });
    await expect.poll(() => page.surfaces()).toHaveLength(1);
    const veil = one('[data-ui="dialog.backdrop"]');
    view.resize(400);
    const spacer = getComputedStyle(veil, "::after");
    await expect.poll(() => [spacer.height, spacer.marginBottom]).toEqual(["316px", "-316px"]);
    expect(getComputedStyle(veil).paddingBottom).toBe("316px");
    // A dialog taller than the room above the keyboard, and no taller than the screen.
    one('[data-ui="dialog"]').style.height = "500px";
    expect(veil.scrollHeight - veil.clientHeight).toBe(16 + 500 + 316 - 700);
  });
});

describe("a field in a Dialog and an on-screen keyboard", () => {
  it.for(["layout", "visual"] as const)(
    "is in sight above the keyboard, places counted from the %s viewport",
    async (counted) => {
      const view = fakeViewport();
      const page = await dialogPage({ initial: true, content: "deep" });
      await expect.poll(() => page.surfaces()).toHaveLength(1);
      const field = page.get("deep");
      field.focus({ preventScroll: true });
      expect(field.getBoundingClientRect().top).toBeGreaterThan(700);
      if (counted === "visual") countFromVisual(view);
      view.resize(400, 120);
      // What can be seen is 120 to 520 of the layout viewport. WebKit calls that 0 to 400.
      const from = counted === "visual" ? 0 : 120;
      const rect = field.getBoundingClientRect();
      expect(rect.bottom).toBeLessThanOrEqual(from + 400);
      expect(rect.top).toBeGreaterThanOrEqual(from);
    },
  );
});

describe("a finger on a modal", () => {
  it("moves what scrolls inside it, and never the page behind", async () => {
    const page = await sheetPage({ content: "long" });
    expect(touch(one('[data-ui="sheet.backdrop"]'))).toBe("pinch-zoom");
    expect(touch(page.surface())).toBe("pinch-zoom");
    expect(touch(page.get("body"))).toBe("auto");
  });

  it("scrolls a dialog from anywhere on it", async () => {
    const page = await dialogPage({ initial: true });
    await expect.poll(() => page.surfaces()).toHaveLength(1);
    expect(touch(one('[data-ui="dialog.backdrop"]'))).toBe("auto");
    expect(touch(one('[data-ui="dialog"]'))).toBe("auto");
  });
});
