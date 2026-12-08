import { flushSync } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { nameOf, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { menuPage, type Changed, type Ran, type Staged } from "./menu.fixture.js";

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

// New, Share (Copy link, More (Print)), Import (disabled), Close.
async function nested(props: Parameters<typeof menuPage>[0] = {}): Promise<Staged> {
  const page = await menuPage({ kind: "nested", ...props });
  await page.open();
  return page;
}

/** A move of the mouse over a row, as the list hears of it. */
function over(row: Element, x: number): void {
  const move = { bubbles: true, pointerType: "mouse", clientX: x, clientY: 5 };
  row.dispatchEvent(new PointerEvent("pointermove", move));
}

describe("Menu submenus, with the keyboard", () => {
  it("opens one beside its row for ArrowRight, named by the row, with focus on its first item", async () => {
    const page = await nested();
    await userEvent.keyboard("{ArrowDown}{ArrowRight}");
    await expect.poll(page.focus).toBe("Copy link");
    const [, inner] = page.lists();
    const share = page.row("Share");
    expect(share.getAttribute("aria-haspopup")).toBe("menu");
    expect(share.getAttribute("aria-expanded")).toBe("true");
    expect(share.getAttribute("aria-controls")).toBe(inner?.id);
    expect(nameOf(inner ?? null)).toBe("Share");
    expect(page.rows(inner)).toEqual(["Copy link", "More"]);
    const surface = inner?.closest<HTMLElement>("[popover]");
    await expect.poll(() => surface?.dataset.placement).toBe("right-start");
    // The row stays marked, and the ring is on the row that has focus.
    expect("active" in share.dataset).toBe(true);
  });

  it("closes one level for Escape and for ArrowLeft, with focus back on its row", async () => {
    const page = await nested();
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect.poll(page.focus).toBe("Copy link");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect.poll(page.focus).toBe("Print");
    expect(page.lists()).toHaveLength(3);
    await userEvent.keyboard("{Escape}");
    await expect.poll(page.focus).toBe("More");
    expect(page.lists()).toHaveLength(2);
    await userEvent.keyboard("{ArrowLeft}");
    await expect.poll(page.focus).toBe("Share");
    expect(page.lists()).toHaveLength(1);
    await userEvent.keyboard("{ArrowLeft}");
    expect(page.lists()).toHaveLength(1);
  });
});

describe("Menu submenus, closing all of them", () => {
  it("closes the whole chain for an item in a submenu, with the reason, and for Tab", async () => {
    const onrun = vi.fn<Ran>();
    const onopenchange = vi.fn<Changed>();
    const page = await nested({ onrun, menu: { onopenchange } });
    await userEvent.keyboard("{ArrowDown}{ArrowRight}{ArrowDown}{ArrowRight}");
    await expect.poll(page.focus).toBe("Print");
    await userEvent.keyboard("{Enter}");
    expect(onrun.mock.calls).toEqual([["print"]]);
    await expect.poll(page.lists).toHaveLength(0);
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "select" });
    await expect.poll(page.focus).toBe("trigger");

    await page.open();
    await userEvent.keyboard("{ArrowDown}{ArrowRight}");
    await expect.poll(page.focus).toBe("Copy link");
    await userEvent.keyboard("{Tab}");
    await expect.poll(page.lists).toHaveLength(0);
    expect(page.focus()).toBe("after");
  });

  it("reports what the user did to it, with the reason", async () => {
    const onsub = vi.fn<Changed>();
    const page = await nested({ onsub });
    await userEvent.keyboard("{ArrowDown}{ArrowRight}");
    await expect.poll(page.focus).toBe("Copy link");
    expect(onsub.mock.calls).toEqual([[true, { reason: "trigger" }]]);
    await userEvent.keyboard("{ArrowLeft}");
    await expect.poll(page.focus).toBe("Share");
    expect(onsub).toHaveBeenLastCalledWith(false, { reason: "escape" });
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(page.focus).toBe("Copy link");
    await userEvent.keyboard("{Enter}");
    await expect.poll(page.lists).toHaveLength(0);
    expect(onsub).toHaveBeenLastCalledWith(false, { reason: "select" });
  });

  it("skips a disabled one, which never opens", async () => {
    const page = await nested();
    await userEvent.keyboard("{End}{ArrowUp}");
    expect(page.focus()).toBe("Share");
    await userEvent.click(page.row("Import"), { force: true });
    expect(page.lists()).toHaveLength(1);
    expect(page.row("Import").getAttribute("aria-expanded")).toBe("false");
  });
});

describe("Menu submenus, with the pointer", () => {
  // By a clock the test holds: a hover takes a browser under the whole suite longer than the
  // pointer has to rest, and the submenu is there before the test can look.
  it("waits until the pointer has rested on the row, and not before", async () => {
    const page = await nested();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    // The first place the pointer is seen at is no move.
    over(page.row("New"), 5);
    over(page.row("Share"), 6);
    vi.advanceTimersByTime(140);
    flushSync();
    expect(page.lists()).toHaveLength(1);
    vi.advanceTimersByTime(20);
    flushSync();
    vi.useRealTimers();
    await expect.poll(page.lists).toHaveLength(2);
  });

  it("opens one for a pointer that rests on its row, and closes it when the pointer settles on another", async () => {
    const page = await nested();
    await userEvent.hover(page.row("New"));
    await userEvent.hover(page.row("Share"));
    await expect.poll(page.lists).toHaveLength(2);
    // Focus stays on the row until the pointer is in the submenu.
    expect(page.focus()).toBe("Share");
    await userEvent.hover(page.row("Copy link"));
    await expect.poll(page.focus).toBe("Copy link");
    await userEvent.hover(page.row("Close"));
    await expect.poll(page.lists).toHaveLength(1);
    expect(page.focus()).toBe("Close");
  });

  it("opens one at once for a press, and closes everything for a press on an item in it", async () => {
    const onrun = vi.fn<Ran>();
    const page = await nested({ onrun });
    await userEvent.click(page.row("Share"));
    expect(page.lists()).toHaveLength(2);
    await userEvent.click(page.row("Copy link"));
    expect(onrun.mock.calls).toEqual([["link"]]);
    await expect.poll(page.lists).toHaveLength(0);
  });
});
