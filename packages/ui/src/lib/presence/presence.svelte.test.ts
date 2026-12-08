import { flushSync } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { popoverPage } from "../popover/popover.fixture.js";
import { pointerAway, wait } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";

// Presence is tested through a Popover: it is the first thing built on it.

afterEach(pointerAway);

function panel(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-ui="popover"]');
}

// The way in is over. A panel that closes before that has little or nothing left to undo.
async function arrived(): Promise<void> {
  await expect.poll(() => getComputedStyle(panel() ?? document.body).opacity).toBe("1");
  await expect.poll(() => panel()?.getAnimations()).toHaveLength(0);
}

describe("Presence", () => {
  it("keeps the content for the whole way out, inert, while the state has changed at once", async () => {
    const page = await popoverPage({ duration: "300ms" });
    await userEvent.click(page.get("trigger"));
    await arrived();
    // The key is made here and read with nothing awaited after it. A key the driver presses
    // takes a browser under the whole suite longer than the way out does.
    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    flushSync();
    expect(page.state()).toBe("false false");
    const leaving = panel();
    expect(leaving?.dataset.state).toBe("closed");
    expect(leaving?.inert).toBe(true);
    // The way out is held, and the content with it, for longer than the way out takes.
    const ways = leaving?.getAnimations({ subtree: true }) ?? [];
    expect(ways.length).toBeGreaterThan(0);
    ways.forEach((way) => {
      way.pause();
    });
    await wait(400);
    expect(panel()).toBe(leaving);
    ways.forEach((way) => {
      way.finish();
    });
    await expect.poll(() => panel()).toBeNull();
  });

  it("turns around when it is opened again on its way out, and keeps what was in it", async () => {
    const page = await popoverPage({ duration: "300ms" });
    await userEvent.click(page.get("trigger"));
    const first = panel();
    await userEvent.fill(page.get("first"), "typed");
    await arrived();
    page.set(false);
    await expect.poll(() => panel()?.dataset.state).toBe("closed");
    page.set(true);
    await expect.poll(() => panel()?.dataset.state).toBe("open");
    await wait(400);
    expect(panel()).toBe(first);
    expect(first?.inert).toBe(false);
    expect((page.get("first") as HTMLInputElement).value).toBe("typed");
  });
});

describe("Presence, without a way out to wait for", () => {
  it("has nothing to wait for when it closes before it has arrived", async () => {
    const page = await popoverPage({ duration: "300ms" });
    page.set(true);
    await expect.poll(() => panel()).not.toBeNull();
    page.set(false);
    await expect.poll(() => panel(), { timeout: 150 }).toBeNull();
  });

  it("removes the content at once where nothing moves", async () => {
    const page = await popoverPage({ duration: "0s" });
    await userEvent.click(page.get("trigger"));
    page.set(false);
    await expect.poll(() => panel(), { timeout: 100 }).toBeNull();
  });

  it.for([false, true])("is never left behind by fast toggling (ends open: %s)", async (ends) => {
    const page = await popoverPage({ duration: "40ms", popover: { closeOnFocusOut: false } });
    const turns = Array.from({ length: 21 }, (_, index) => index % 2 === 0);
    for (const open of ends ? turns : turns.slice(0, 20)) page.set(open);
    await wait(150);
    expect(page.container.querySelectorAll('[data-ui="popover"]')).toHaveLength(ends ? 1 : 0);
    expect(page.panels()).toHaveLength(ends ? 1 : 0);
  });
});
