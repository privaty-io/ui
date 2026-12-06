import { afterEach, describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";
import { pointerAway, still } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Page from "./busy.fixture.svelte";
import type { BusyPage, Held } from "./busy.fixture.js";

// A field that is busy takes no edits and looks as it did, so the buttons it has for editing
// are still there to be pressed. None of them does anything.

afterEach(async () => {
  await pointerAway();
});

interface Staged {
  root: HTMLElement;
  read: () => Held;
}

async function busyPage(given: BusyPage = {}): Promise<Staged> {
  const screen = await render(Page, given);
  const root = screen.container.querySelector<HTMLElement>('[data-test="busy"]');
  if (root === null) throw new Error("no page");
  still(root);
  return { root, read: (screen.component as unknown as { read: () => Held }).read };
}

const layer = ":popover-open:not([data-layer-exempt])";

// The part to press, and which of them where a control has several.
const tools: [part: string, at?: number][] = [
  ["text-input.clear"],
  ["search-input.clear"],
  ["number-input.increment"],
  ["number-input.decrement"],
  ["select.clear"],
  ["select.trigger"],
  ["multi-select.clear"],
  ["multi-select.trigger"],
  ["tag.remove", 0],
  ["combobox.clear"],
  ["combobox.chevron"],
  ["tags-input.clear"],
  ["tag.remove", 1],
  ["date-input.clear"],
  ["date-picker.clear"],
  ["date-picker.button"],
  ["time-picker.clear"],
  ["time-picker.button"],
];

describe("a control that is busy", () => {
  it("draws what it has for editing, the read-only look and its marker left as they were", async () => {
    const { root } = await busyPage();
    const missing = tools.filter(([part]) => root.querySelector(`[data-ui="${part}"]`) === null);
    expect(missing).toEqual([]);
    expect(root.querySelectorAll("[data-readonly]")).toHaveLength(0);
    // The two required fields: one locked by its own prop, one by the fieldset around it.
    expect(root.querySelectorAll('[data-ui="field.marker"]')).toHaveLength(2);
  });

  it.for(tools)("does nothing for a press on %s", async ([part, at = 0]) => {
    const { root, read } = await busyPage();
    const before = read();
    const tool = root.querySelectorAll<HTMLElement>(`[data-ui="${part}"]`).item(at);
    await page.elementLocator(tool).click({ force: true });
    expect(read()).toEqual(before);
    expect(document.querySelector(layer)).toBeNull();
  });

  it("takes no typing, no key and no press on a box", async () => {
    const { root, read } = await busyPage();
    const before = read();
    const text = root.querySelector<HTMLInputElement>('[data-ui="text-input.input"]');
    expect(text?.readOnly).toBe(true);
    const box = root.querySelector<HTMLInputElement>('[data-ui="checkbox"] input');
    if (box) await page.elementLocator(box).click({ force: true });
    const number = root.querySelector<HTMLInputElement>(
      '[data-ui="number-input"] [role="spinbutton"]',
    );
    number?.focus();
    number?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(read()).toEqual(before);
  });

  it("is drawn read-only, without its tools, when it is so by design", async () => {
    const { root } = await busyPage({ lock: true });
    const drawn = tools.filter(([part]) => root.querySelector(`[data-ui="${part}"]`) !== null);
    // What opens a control stays, and says that it does not.
    expect(drawn.map(([part]) => part)).toEqual([
      "select.trigger",
      "multi-select.trigger",
      "combobox.chevron",
      "date-picker.button",
      "time-picker.button",
    ]);
    expect(root.querySelectorAll('[data-ui="field.marker"]')).toHaveLength(0);
    expect(root.querySelectorAll("[data-field][data-readonly]").length).toBeGreaterThan(10);
  });
});
