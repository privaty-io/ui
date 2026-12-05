import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { announce } from "../announcer/announcer.js";
import { announced, announcerReady, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { dialogPage } from "./dialog.fixture.js";

beforeAll(announcerReady);

afterEach(async () => {
  cleanup();
  await pointerAway();
});

function inert(element: Element | null): boolean {
  return element?.closest("[inert]") !== null;
}

describe("Dialog and the page behind it", () => {
  it("makes the page inert while it is open, and holds it still until it has left", async () => {
    const page = await dialogPage({ duration: "150ms" });
    await userEvent.click(page.get("trigger"));
    expect([inert(page.get("before")), inert(page.get("trigger"))]).toEqual([true, true]);
    expect(inert(page.get("first"))).toBe(false);
    expect(inert(page.part("backdrop"))).toBe(false);

    await userEvent.keyboard("{Escape}");
    expect(page.state()).toBe("false false false");
    // The trigger has the focus back at once, so the page is given back as the way out
    // begins. The dialog itself takes nothing more, and its veil is still over the page.
    expect([inert(page.get("before")), inert(page.get("trigger"))]).toEqual([false, false]);
    expect(page.root()?.inert).toBe(true);
    expect(page.part("backdrop")).not.toBeNull();
    expect(getComputedStyle(document.documentElement).overflowY).toBe("hidden");
    await expect.poll(() => page.root()).toBeNull();
    expect(document.querySelector("[inert]")).toBeNull();
    expect(getComputedStyle(document.documentElement).overflowY).not.toBe("hidden");
  });

  it("keeps the page from scrolling, and moves nothing sideways", async () => {
    const page = await dialogPage({ tall: true });
    const root = document.documentElement;
    const width = page.get("wide").getBoundingClientRect().width;
    await userEvent.click(page.get("trigger"));
    expect(getComputedStyle(root).overflowY).toBe("hidden");
    expect(page.get("wide").getBoundingClientRect().width).toBe(width);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => getComputedStyle(root).overflowY).not.toBe("hidden");
    expect(page.get("wide").getBoundingClientRect().width).toBe(width);
    expect(root.style.scrollbarGutter).toBe("");
  });

  it("takes a press on the backdrop for itself: what is under it is not pressed", async () => {
    const page = await dialogPage();
    let presses = 0;
    page.get("before").addEventListener("click", () => {
      presses += 1;
    });
    await userEvent.click(page.get("trigger"));
    const under = page.get("before").getBoundingClientRect();
    const position = { x: under.left + under.width / 2, y: under.top + under.height / 2 };
    await userEvent.click(page.part("backdrop") ?? document.body, { position });
    await expect.poll(() => page.state()).toBe("false false false");
    expect(presses).toBe(0);
  });
});

describe("Dialog that loses its place in the page", () => {
  it("gives the page back when it is taken away while open", async () => {
    const page = await dialogPage();
    await userEvent.click(page.get("trigger"));
    expect(inert(page.get("before"))).toBe(true);
    cleanup();
    expect(document.querySelector("[inert]")).toBeNull();
    expect(getComputedStyle(document.documentElement).overflowY).not.toBe("hidden");
  });

  it("closes when its trigger leaves the page", async () => {
    const page = await dialogPage();
    await userEvent.click(page.get("trigger"));
    await page.rerender({ triggered: false });
    await expect.poll(() => page.state()).toBe("false false false");
  });
});

describe("Dialog, notices and announcements", () => {
  it("leaves a notice above it visible and usable, and is not closed by a press on it", async () => {
    const page = await dialogPage({ notice: true });
    await userEvent.click(page.get("trigger"));
    const button = page.get("notice-button");
    const box = button.getBoundingClientRect();
    expect(inert(button)).toBe(false);
    expect(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)).toBe(button);
    await userEvent.click(button);
    expect(page.get("pressed").textContent).toBe("1");
    expect(page.surfaces()).toHaveLength(1);
  });

  it("lets what is announced be heard", async () => {
    const page = await dialogPage();
    await userEvent.click(page.get("trigger"));
    announce("Saved");
    await expect.poll(() => announced()).toContain("Saved");
    expect(inert(document.querySelector('[data-ui="announcer.polite"]'))).toBe(false);
  });
});

describe("Dialogs and popovers in each other", () => {
  it("puts a dialog above the one it was opened from, which is inert until it closes", async () => {
    const page = await dialogPage({ nested: true });
    await userEvent.click(page.get("trigger"));
    await userEvent.click(page.get("inner-trigger"));
    expect(page.surfaces()).toHaveLength(2);
    expect([inert(page.get("first")), inert(page.get("inner-button"))]).toEqual([true, false]);

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.state()).toBe("true false false");
    await expect.poll(() => document.activeElement).toBe(page.get("inner-trigger"));
    expect(inert(page.get("first"))).toBe(false);
    expect(inert(page.get("before"))).toBe(true);
  });

  it("lets a popover inside work, and closes it first", async () => {
    const page = await dialogPage({ nested: true });
    await userEvent.click(page.get("trigger"));
    await userEvent.click(page.get("popover-trigger"));
    expect(page.state()).toBe("true false true");
    expect(inert(page.get("popover-button"))).toBe(false);
    await userEvent.click(page.get("popover-button"));
    expect(page.state()).toBe("true false true");

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.state()).toBe("true false false");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.state()).toBe("false false false");
  });

  it("closes a popover inside for a press beside it, and itself for one on the backdrop", async () => {
    const page = await dialogPage({ nested: true });
    await userEvent.click(page.get("trigger"));
    await userEvent.click(page.get("popover-trigger"));
    await userEvent.click(page.get("first"));
    await expect.poll(() => page.state()).toBe("true false false");
    await userEvent.click(page.get("popover-trigger"));
    await userEvent.click(page.part("backdrop") ?? document.body, { position: { x: 5, y: 5 } });
    await expect.poll(() => page.state()).toBe("false false false");
  });

  it("closes a popover that is open outside it", async () => {
    const page = await dialogPage({ outside: true });
    await userEvent.click(page.get("outside-trigger"));
    expect(page.find("outside-content")).not.toBeNull();
    page.set(true);
    await expect.poll(() => page.surfaces()).toHaveLength(1);
    await expect.poll(() => page.find("outside-content")).toBeNull();
  });
});
