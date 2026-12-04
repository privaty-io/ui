import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Page from "./select-layers.fixture.svelte";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

function one(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`Nothing matches ${selector}`);
  return found;
}

const state = (): string => one('[data-test="state"]').textContent;
const listOpen = (): boolean => document.querySelector('[id$="-popup"]:popover-open') !== null;

async function inside(within: "dialog" | "popover", searchable = false) {
  await render(Page, { within, searchable });
  await userEvent.click(one('[data-test="outer"]'));
  await expect.poll(state).toContain("true");
  const trigger = one('[data-ui="select.trigger"]');
  await userEvent.click(trigger);
  await expect.poll(listOpen).toBe(true);
  return trigger;
}

describe.for(["dialog", "popover"] as const)("Select inside a %s", (within) => {
  it("closes for the first Escape, and what it is in for the second", async () => {
    const trigger = await inside(within);
    await userEvent.keyboard("{Escape}");
    await expect.poll(listOpen).toBe(false);
    expect(state()).toContain("true");
    expect(document.activeElement).toBe(trigger);
    await userEvent.keyboard("{Escape}");
    await expect.poll(state).toContain("false");
  });
});

// The rest is asked once: what holds a layer open is the same for a dialog and a popover.
describe("Select inside a dialog", () => {
  const within = "dialog";

  it("leaves what it is in open when a row is pressed", async () => {
    await inside(within);
    const rows = [...document.querySelectorAll<HTMLElement>('[role="option"]')];
    await userEvent.click(rows.at(2) ?? document.body);
    await expect.poll(listOpen).toBe(false);
    expect(state()).toBe('true "Banana"');
  });

  it("takes focus into its search field, and what it is in stays open", async () => {
    await inside(within, true);
    const search = one('[data-ui="select.search"]');
    await expect.poll(() => document.activeElement).toBe(search);
    await userEvent.keyboard("ch");
    expect(state()).toContain("true");
    await userEvent.keyboard("{Escape}");
    expect(listOpen()).toBe(true);
    await userEvent.keyboard("{Escape}");
    await expect.poll(listOpen).toBe(false);
    expect(state()).toContain("true");
  });

  it("moves on within what it is in for Tab", async () => {
    await inside(within);
    await userEvent.keyboard("{ArrowDown}");
    await userEvent.keyboard("{Tab}");
    await expect.poll(listOpen).toBe(false);
    expect(state()).toBe('true "Apricot"');
    expect(document.activeElement).toBe(one('[data-test="last"]'));
  });
});
