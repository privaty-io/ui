import type { ComponentProps } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { page as browser, userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Page from "./drawer.fixture.svelte";

type Changed = (open: boolean, detail: { reason: string }) => void;

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await browser.viewport(1000, 700);
  await pointerAway();
});

const opposite = { right: "left", left: "right", top: "bottom", bottom: "top" } as const;

function get(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-test="${name}"], [data-ui="${name}"]`);
  if (!element) throw new Error(`Nothing named ${name}`);
  return element;
}

async function opened(props: ComponentProps<typeof Page> = {}): Promise<HTMLElement> {
  await browser.viewport(1000, 700);
  await render(Page, props);
  await userEvent.click(get("trigger"));
  await expect.poll(() => get("drawer").matches(":popover-open")).toBe(true);
  return get("drawer");
}

describe("Drawer, its edge and its size", () => {
  it.for([
    ["right", "md", 448, 700],
    ["left", "sm", 320, 700],
    ["top", "sm", 1000, 320],
    ["bottom", "lg", 1000, 640],
  ] as const)("sits at the %s edge, %s", async ([side, size, width, height]) => {
    const panel = await opened({ drawer: { side, size } });
    const box = panel.getBoundingClientRect();
    expect([panel.dataset.side, panel.dataset.size]).toEqual([side, size]);
    expect([box.width, box.height]).toEqual([width, height]);
    expect(box[side]).toBe(side === "right" ? 1000 : side === "bottom" ? 700 : 0);
    // The one border it keeps is the one that faces the page.
    const facing = { right: "Left", left: "Right", top: "Bottom", bottom: "Top" } as const;
    expect(getComputedStyle(panel)[`border${facing[side]}Width`]).toBe("1px");
    expect(getComputedStyle(panel)[`border${facing[opposite[side]]}Width`]).toBe("0px");
  });

  it("leaves a strip of backdrop, and takes the rest of a narrow viewport", async () => {
    const panel = await opened({ drawer: { size: "lg" } });
    expect(panel.getBoundingClientRect().width).toBe(640);
    await browser.viewport(500, 700);
    await expect.poll(() => panel.getBoundingClientRect().width).toBe(500 - 48);
    expect(panel.getBoundingClientRect().left).toBe(48);
  });

  it("keeps its header and footer in place while the body scrolls", async () => {
    const panel = await opened({ long: true });
    const body = get("drawer.body");
    body.scrollTop = 400;
    const box = panel.getBoundingClientRect();
    expect(get("drawer.header").getBoundingClientRect().top).toBeGreaterThanOrEqual(box.top);
    expect(get("drawer.footer").getBoundingClientRect().bottom).toBeLessThanOrEqual(box.bottom);
    expect(body.scrollTop).toBe(400);
    expect(panel.scrollWidth).toBe(panel.clientWidth);
  });
});

describe("Drawer as a modal", () => {
  it("is a named dialog over an inert page, with focus inside", async () => {
    const panel = await opened();
    expect(panel.getAttribute("role")).toBe("dialog");
    expect(panel.getAttribute("aria-modal")).toBe("true");
    expect(panel.getAttribute("aria-labelledby")).toBe(get("drawer.title").id);
    expect(get("trigger").closest("[inert]")).not.toBeNull();
    expect(document.activeElement).toBe(get("first"));
    expect(get("drawer.close").getAttribute("aria-label")).toBe("Close");
  });

  it("closes for Escape, the backdrop, its close button and the content, each with its reason", async () => {
    const onopenchange = vi.fn<Changed>();
    await opened({ drawer: { onopenchange } });
    const again = async (): Promise<void> => {
      await expect.poll(() => get("state").textContent).toBe("false");
      await expect.poll(() => document.querySelector('[data-ui="drawer"]')).toBeNull();
      await userEvent.click(get("trigger"));
    };
    await userEvent.keyboard("{Escape}");
    await again();
    await userEvent.click(get("drawer.backdrop"), { position: { x: 5, y: 5 } });
    await again();
    await userEvent.click(get("drawer.close"));
    await again();
    await userEvent.click(get("done"));
    await expect.poll(() => get("state").textContent).toBe("false");
    await expect.poll(() => document.activeElement).toBe(get("trigger"));

    const closes = onopenchange.mock.calls.filter(([to]) => !to).map(([, detail]) => detail.reason);
    expect(closes).toEqual(["escape", "outside-press", "close-button", "close-button"]);
  });

  it("slides out before it leaves the page", async () => {
    const panel = await opened({ duration: "200ms" });
    await expect.poll(() => panel.getAnimations()).toHaveLength(0);
    await userEvent.keyboard("{Escape}");
    expect(panel.dataset.state).toBe("closed");
    expect(panel.isConnected).toBe(true);
    await expect.poll(() => panel.getBoundingClientRect().left).toBeGreaterThan(552);
    await expect.poll(() => panel.isConnected).toBe(false);
  });
});
