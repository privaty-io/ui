import type { ComponentProps } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { page as browser, userEvent } from "vitest/browser";
import { dragBy, press, release } from "../gestures/swipe.fixture.js";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Page from "./popover-sheet.fixture.svelte";

type Changed = (open: boolean, detail: { reason: string }) => void;

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await browser.viewport(1000, 700);
  await pointerAway();
});

function find(name: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-test="${name}"], [data-ui="${name}"]`);
}

function get(name: string): HTMLElement {
  const element = find(name);
  if (!element) throw new Error(`Nothing named ${name}`);
  return element;
}

function surface(): HTMLElement | null {
  return document.querySelector<HTMLElement>("[data-presentation]:popover-open");
}

async function opened(
  width: number,
  props: ComponentProps<typeof Page> = {},
): Promise<HTMLElement> {
  await browser.viewport(width, 700);
  await render(Page, props);
  await userEvent.click(get("trigger"));
  await expect.poll(surface).not.toBeNull();
  return surface() ?? document.body;
}

async function reopened(): Promise<HTMLElement> {
  await expect.poll(() => get("state").textContent).toBe("false");
  await expect.poll(surface).toBeNull();
  await userEvent.click(get("trigger"));
  await expect.poll(surface).not.toBeNull();
  return surface() ?? document.body;
}

describe("Popover, which presentation it opens in", () => {
  it.for([
    [1000, "auto", "popover"],
    [640, "auto", "popover"],
    [639, "auto", "sheet"],
    [400, "auto", "sheet"],
    [400, "popover", "popover"],
    [1000, "sheet", "sheet"],
  ] as const)("at %i wide with %s: a %s", async ([width, presentation, expected]) => {
    const panel = await opened(width, { popover: { presentation } });
    expect(panel.dataset.presentation).toBe(expected);
    expect(panel.dataset.ui).toBe(expected);
  });

  it("keeps the one it opened in while it is open, and asks again the next time", async () => {
    const panel = await opened(400);
    expect(panel.dataset.presentation).toBe("sheet");
    await browser.viewport(1000, 700);
    expect(surface()?.dataset.presentation).toBe("sheet");
    expect(find("sheet.backdrop")).not.toBeNull();
    await userEvent.keyboard("{Escape}");
    expect((await reopened()).dataset.presentation).toBe("popover");
    await browser.viewport(400, 700);
    expect(surface()?.dataset.presentation).toBe("popover");
  });

  it("keeps what is typed in content that stays mounted, from one presentation to the other", async () => {
    const panel = await opened(1000, { popover: { keepMounted: true } });
    expect(panel.dataset.presentation).toBe("popover");
    const field = get("field");
    await userEvent.fill(field, "kept");
    await userEvent.keyboard("{Escape}");
    await browser.viewport(400, 700);
    expect((await reopened()).dataset.presentation).toBe("sheet");
    expect(get("field")).toBe(field);
    expect((get("field") as HTMLInputElement).value).toBe("kept");
  });
});

describe("Popover as a sheet", () => {
  it("is the sheet's surface around a plain container", async () => {
    const panel = await opened(400);
    expect(panel.getAttribute("role")).toBe("dialog");
    expect(panel.getAttribute("aria-modal")).toBe("true");
    expect(panel.getAttribute("aria-labelledby")).toBe(get("sheet.title").id);
    expect(get("sheet.title").textContent.trim()).toBe("Filters");
    expect(find("popover.title")).toBeNull();
    const own = get("popover");
    expect(get("sheet.body").contains(own)).toBe(true);
    // Its body is a sheet's: the edges with more beyond them are marked, and fade.
    expect("shadows" in get("sheet.body").dataset).toBe(true);
    expect(own.hasAttribute("role")).toBe(false);
    expect(own.contains(get("field"))).toBe(true);
    expect(get("sheet.close").getAttribute("aria-label")).toBe("Close");
    expect(get("sheet.handle").getAttribute("aria-hidden")).toBe("true");
    const box = panel.getBoundingClientRect();
    expect([box.left, box.width, box.bottom]).toEqual([0, 400, 700]);
  });

  it("blocks the page as a modal does, and gives it back", async () => {
    await opened(400);
    expect(get("beside").closest("[inert]")).not.toBeNull();
    expect(getComputedStyle(document.documentElement).overflowY).toBe("hidden");
    expect(get("trigger").getAttribute("aria-expanded")).toBe("true");
    await userEvent.keyboard("{Escape}");
    await expect.poll(surface).toBeNull();
    expect(document.querySelector("[inert]")).toBeNull();
    await expect.poll(() => document.activeElement).toBe(get("trigger"));
  });
});

describe("Popover as a sheet, focus and what closes it", () => {
  it("starts with focus on the surface and not in the text field, and keeps Tab inside", async () => {
    const panel = await opened(400);
    expect(document.activeElement).toBe(panel);
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(get("sheet.close"));
    await userEvent.keyboard("{Tab}{Tab}{Tab}");
    expect(document.activeElement).toBe(get("sheet.close"));
  });

  it("closes for Escape, the backdrop, the close button, the content and a swipe", async () => {
    const onopenchange = vi.fn<Changed>();
    await opened(400, { popover: { onopenchange } });
    await userEvent.keyboard("{Escape}");
    await reopened();
    await userEvent.click(get("sheet.backdrop"), { position: { x: 5, y: 5 } });
    await reopened();
    await userEvent.click(get("sheet.close"));
    await reopened();
    await userEvent.click(get("done"));
    await reopened();
    press(get("sheet.handle"));
    await dragBy(0, 30);
    release();
    await expect.poll(() => get("state").textContent).toBe("false");

    const closes = onopenchange.mock.calls.filter(([to]) => !to).map(([, detail]) => detail.reason);
    expect(closes).toEqual(["escape", "outside-press", "close-button", "close-button", "swipe"]);
  });
});

describe("Popover beside its anchor, next to the same content", () => {
  it("is the popover itself, with focus in its first field and the page left alone", async () => {
    const panel = await opened(1000);
    expect(panel.getAttribute("role")).toBe("dialog");
    expect(panel.hasAttribute("aria-modal")).toBe(false);
    expect(find("sheet.backdrop")).toBeNull();
    expect(find("sheet.handle")).toBeNull();
    expect(get("popover.title").textContent.trim()).toBe("Filters");
    expect(document.activeElement).toBe(get("field"));
    expect(get("beside").closest("[inert]")).toBeNull();
  });
});
