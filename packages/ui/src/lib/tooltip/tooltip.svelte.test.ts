import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { pointerAway, wait } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { tooltipPage } from "./tooltip.fixture.js";

type Changed = (open: boolean, detail: { reason: string }) => void;

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  await pointerAway();
});

describe("Tooltip, after its delay", () => {
  it("opens once the pointer has rested on the trigger", async () => {
    // The delay runs on a clock the test holds: a hover takes a browser under the whole suite
    // longer than a delay a test could wait for.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const page = await tooltipPage({ hint: { openDelay: 60_000 } });
    await userEvent.hover(page.get("first"));
    expect(page.bubbles()).toHaveLength(0);
    vi.advanceTimersByTime(60_000);
    flushSync();
    vi.useRealTimers();
    await expect.poll(() => page.shown()).toBe("Saves the page");
    expect(page.bubbles()[0]?.getAttribute("role")).toBe("tooltip");
  });
});

describe("Tooltip, when it opens", () => {
  // Past the moment in which a tooltip that follows another opens without delay.
  beforeEach(async () => {
    await wait(320);
  });

  it("does not open for a pointer that left before that", async () => {
    const page = await tooltipPage({ hint: { openDelay: 100 } });
    await userEvent.hover(page.get("first"));
    await userEvent.unhover(page.get("first"));
    await wait(220);
    expect(page.bubbles()).toHaveLength(0);
  });

  it("opens the next one at once while one shows and for a moment after it has closed, and not after that", async () => {
    const page = await tooltipPage({ options: { openDelay: 5000 } });
    await page.tabTo("first");
    await expect.poll(() => page.shown()).toBe("Saves the page");
    await userEvent.hover(page.get("second"));
    await expect.poll(() => page.shown()).toBe("Copy link");

    // The moment is counted by the machine's clock, and a hover takes a browser under load
    // longer than it lasts. The clock stands still from here, and is moved by the test.
    const closed = performance.now();
    const clock = vi.spyOn(performance, "now").mockReturnValue(closed);
    await userEvent.unhover(page.get("second"));
    await expect.poll(() => page.bubbles()).toHaveLength(0);
    await userEvent.hover(page.get("second"));
    await expect.poll(() => page.shown()).toBe("Copy link");

    await userEvent.unhover(page.get("second"));
    await expect.poll(() => page.bubbles()).toHaveLength(0);
    clock.mockReturnValue(closed + 301);
    await userEvent.hover(page.get("second"));
    await wait(60);
    expect(page.bubbles()).toHaveLength(0);
  });
});

describe("Tooltip, from the keyboard and from a press", () => {
  it("opens at once on focus from the keyboard, and closes when focus leaves", async () => {
    const page = await tooltipPage({ hint: { openDelay: 5000 } });
    await page.tabTo("first");
    expect(page.shown()).toBe("Saves the page");
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    await expect.poll(() => page.bubbles()).toHaveLength(0);
  });

  it("does not open for focus that a press caused, and stays away until the pointer comes back", async () => {
    const page = await tooltipPage();
    await userEvent.click(page.get("first"));
    expect(document.activeElement).toBe(page.get("first"));
    await wait(30);
    expect(page.bubbles()).toHaveLength(0);
    await userEvent.unhover(page.get("first"));
    await userEvent.hover(page.get("first"));
    await expect.poll(() => page.shown()).toBe("Saves the page");
  });

  it("never opens on touch", async () => {
    const page = await tooltipPage();
    const touch = { pointerType: "touch", bubbles: true };
    page.get("first").dispatchEvent(new PointerEvent("pointerenter", touch));
    page.get("second").dispatchEvent(new PointerEvent("pointerenter", touch));
    await wait(30);
    expect(page.bubbles()).toHaveLength(0);
  });
});

describe("Tooltip, what closes it", () => {
  it("reports each cause with its reason, and nothing for the binding", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await tooltipPage({ hint: { onopenchange } });
    const first = page.get("first");
    const closed = async (): Promise<void> => {
      await expect.poll(() => page.get("state").textContent).toBe("false");
    };

    await userEvent.hover(first);
    await userEvent.unhover(first);
    await closed();
    await page.tabTo("first");
    await userEvent.keyboard("{Escape}");
    await closed();
    first.blur();
    await page.tabTo("first");
    await userEvent.keyboard("{Enter}");
    await closed();
    first.blur();
    await page.tabTo("first");
    first.blur();
    await closed();

    expect(
      onopenchange.mock.calls.map(([open, detail]) => `${String(open)} ${detail.reason}`),
    ).toEqual(
      [
        "true hover",
        "false hover",
        "true focus",
        "false escape",
        "true focus",
        "false trigger",
      ].concat(["true focus", "false focus"]),
    );
    onopenchange.mockClear();
    page.set(true);
    await expect.poll(() => page.shown()).toBe("Saves the page");
    page.set(false);
    await expect.poll(() => page.bubbles()).toHaveLength(0);
    expect(onopenchange).not.toHaveBeenCalled();
  });
});

describe("Tooltip, what keeps it and what takes it", () => {
  it("stays while the pointer is on the bubble", async () => {
    const page = await tooltipPage({ hint: { closeDelay: 150 } });
    await userEvent.hover(page.get("first"));
    await expect.poll(() => page.shown()).toBe("Saves the page");
    const [bubble] = page.bubbles();
    await userEvent.hover(bubble);
    await wait(260);
    expect(page.shown()).toBe("Saves the page");
    await userEvent.unhover(bubble);
    await expect.poll(() => page.bubbles()).toHaveLength(0);
  });

  it("closes when its trigger is disabled or leaves the page", async () => {
    const page = await tooltipPage();
    await userEvent.hover(page.get("first"));
    await expect.poll(() => page.shown()).toBe("Saves the page");
    await page.rerender({ off: true });
    await expect.poll(() => page.get("state").textContent).toBe("false");

    await page.rerender({ off: false });
    page.set(true);
    await expect.poll(() => page.shown()).toBe("Saves the page");
    await page.rerender({ triggered: false });
    await expect.poll(() => page.get("state").textContent).toBe("false");
  });
});
