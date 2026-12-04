import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { focused, tabsPage } from "./tabs.fixture.js";

afterEach(async () => {
  await pointerAway();
});

const five = [
  { value: 1, label: "One" },
  { value: 2, label: "Two", disabled: true },
  { value: 3, label: "Three" },
  { value: 4, label: "Four" },
  { value: 5, label: "Five" },
];

describe("Tabs keys", () => {
  // One, Two (disabled), Three, Four, Five. Focus starts on Three, which is selected.
  it.for([
    ["horizontal", "{ArrowRight}", "Four"],
    ["horizontal", "{ArrowLeft}", "One"],
    ["horizontal", "{ArrowLeft}{ArrowLeft}", "Five"],
    ["horizontal", "{End}{ArrowRight}", "One"],
    ["horizontal", "{Home}", "One"],
    ["horizontal", "{End}", "Five"],
    ["horizontal", "{ArrowDown}", "Three"],
    ["horizontal", "{ArrowUp}", "Three"],
    ["horizontal", "{Control>}{ArrowRight}{/Control}", "Three"],
    ["vertical", "{ArrowDown}", "Four"],
    ["vertical", "{ArrowUp}", "One"],
    ["vertical", "{ArrowRight}", "Three"],
    ["vertical", "{ArrowLeft}", "Three"],
    ["vertical", "{End}{ArrowDown}", "One"],
  ] as const)("in a %s list, goes for %s to %s and selects it", async ([orientation, keys, to]) => {
    const page = await tabsPage({ items: five, initial: 3, tabs: { orientation } });
    expect(page.list().getAttribute("aria-orientation")).toBe(orientation);
    page.tab("Three").focus();
    await userEvent.keyboard(keys);
    expect(focused()).toBe(to);
    expect(page.selected()).toEqual([to]);
  });

  it("goes the other way with the horizontal arrows where text runs from right to left", async () => {
    const page = await tabsPage({ items: five, initial: 3, tabs: { dir: "rtl" } });
    page.tab("Three").focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(page.selected()).toEqual(["Four"]);
  });

  it("moves focus with manual activation and selects nothing, until Enter or Space", async () => {
    const page = await tabsPage({ items: five, initial: 3, tabs: { activation: "manual" } });
    page.tab("Three").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(focused()).toBe("Four");
    expect(page.selected()).toEqual(["Three"]);
    // The tab focus is on is the one stop, so that Tab leaves the list from it.
    await expect.poll(page.stops).toEqual([-1, -1, -1, 0, -1]);
    await userEvent.keyboard("{Enter}");
    expect(page.selected()).toEqual(["Four"]);
    await userEvent.keyboard("{End} ");
    expect(page.selected()).toEqual(["Five"]);
  });
});

describe("Tabs and the Tab key", () => {
  it("goes from the tab into the panel, and back to the selected tab", async () => {
    const page = await tabsPage({ content: "button", initial: "two" });
    (page.container.querySelector('[data-test="before"]') as HTMLElement).focus();
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe("Two");
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe("Inside Two");
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe("After");
    await userEvent.keyboard("{Shift>}{Tab}{Tab}{/Shift}");
    expect(focused()).toBe("Two");
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(focused()).toBe("Before");
  });

  it("stops at a panel that holds nothing to stop at", async () => {
    const page = await tabsPage();
    page.tab("One").focus();
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe("panel Panel One");
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe("After");
  });

  it("leaves the list for the panel from a tab that is focused and not selected", async () => {
    const page = await tabsPage({ content: "button", tabs: { activation: "manual" } });
    page.tab("One").focus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{Tab}");
    expect(focused()).toBe("Inside One");
    await expect.poll(page.stops).toEqual([0, -1, -1]);
  });
});
