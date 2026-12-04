import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { menuPage, type Changed, type Ran } from "./menu.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

describe("Menu keys", () => {
  // Rename, Share (disabled), Duplicate, Delete. Focus starts on Rename.
  it.for([
    ["{ArrowDown}", "Duplicate"],
    ["{ArrowUp}", "Delete"],
    ["{End}", "Delete"],
    ["{End}{ArrowDown}", "Rename"],
    ["{End}{Home}", "Rename"],
    ["d", "Duplicate"],
    ["dd", "Delete"],
    ["de", "Delete"],
    ["s", "Rename"],
    ["{ArrowRight}", "Rename"],
  ] as const)("goes for %s to %s", async ([keys, to]) => {
    const page = await menuPage();
    await page.open();
    await userEvent.keyboard(keys);
    expect(page.focus()).toBe(to);
    expect(page.lists()).toHaveLength(1);
  });

  it("takes a space as part of what is being typed, and as a press otherwise", async () => {
    const onrun = vi.fn<Ran>();
    const page = await menuPage({ onrun });
    await page.open();
    await userEvent.keyboard("d ");
    expect(onrun).not.toHaveBeenCalled();
    expect(page.lists()).toHaveLength(1);
    await userEvent.keyboard("{Escape}");
    await page.open();
    await userEvent.keyboard(" ");
    expect(onrun.mock.calls).toEqual([["rename"]]);
  });
});

describe("Menu keys, opening and closing", () => {
  it("opens from the trigger for an arrow, at the end the arrow points to", async () => {
    const page = await menuPage();
    page.get("trigger").focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(page.focus).toBe("Rename");
    await userEvent.keyboard("{Escape}");
    await expect.poll(page.focus).toBe("trigger");
    await userEvent.keyboard("{ArrowUp}");
    await expect.poll(page.focus).toBe("Delete");
  });

  it("closes for Escape with focus back on the trigger", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await menuPage({ menu: { onopenchange } });
    await page.open();
    await userEvent.keyboard("{Escape}");
    await expect.poll(page.lists).toHaveLength(0);
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "escape" });
    await expect.poll(page.focus).toBe("trigger");
  });

  it.for([
    ["{Tab}", "after"],
    ["{Shift>}{Tab}{/Shift}", "before"],
  ] as const)("closes for %s and moves on from the trigger", async ([key, to]) => {
    const onopenchange = vi.fn<Changed>();
    const page = await menuPage({ menu: { onopenchange } });
    await page.open();
    await userEvent.keyboard(key);
    await expect.poll(page.lists).toHaveLength(0);
    expect(page.focus()).toBe(to);
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "focus-out" });
  });
});

describe("Menu and the pointer", () => {
  it("makes the row the pointer is over the focused one, and says whether a key led there", async () => {
    const page = await menuPage();
    await page.open();
    const [list] = page.lists();
    expect("keyboard" in (list?.dataset ?? {})).toBe(false);
    await userEvent.keyboard("{ArrowDown}");
    expect("keyboard" in (list?.dataset ?? {})).toBe(true);
    // The first place a pointer is seen at is no move.
    await userEvent.hover(page.row("Rename"));
    await userEvent.hover(page.row("Delete"));
    expect(page.focus()).toBe("Delete");
    expect("active" in page.row("Delete").dataset).toBe(true);
    expect("active" in page.row("Duplicate").dataset).toBe(false);
    expect("keyboard" in (list?.dataset ?? {})).toBe(false);
    await userEvent.hover(page.row("Share"), { force: true });
    expect(page.focus()).toBe("Delete");
  });

  it("goes through its items in the order of the page as they come and go", async () => {
    const page = await menuPage();
    await page.open();
    await page.rerender({ extra: true });
    expect(page.rows()).toEqual(["Rename", "Extra", "Share", "Duplicate", "Delete"]);
    await userEvent.keyboard("{ArrowDown}");
    expect(page.focus()).toBe("Extra");
    // The row focus is on leaves: the keyboard stays in the menu.
    await page.rerender({ extra: false });
    await expect.poll(page.focus).toBe("Rename");
    await userEvent.keyboard("{ArrowDown}");
    expect(page.focus()).toBe("Duplicate");
  });
});
