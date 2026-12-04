import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { part, pointerAway, still } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { tabsPage } from "./tabs.fixture.js";

afterEach(async () => {
  await pointerAway();
});

// How far the indicator is from the selected tab on the sides it follows, in pixels.
function off(root: HTMLElement, sides: readonly ("left" | "right" | "top" | "bottom")[]): number {
  const mark = part(root, "tabs.indicator").getBoundingClientRect();
  const tab = root.querySelector('[aria-selected="true"]')?.getBoundingClientRect();
  if (!tab || mark.width === 0) return Number.POSITIVE_INFINITY;
  return Math.max(...sides.map((side) => Math.abs(mark[side] - tab[side])));
}

describe("Tabs and its indicator", () => {
  const all = ["left", "right", "top", "bottom"] as const;

  it.for([
    ["line", "horizontal", ["left", "right", "bottom"]],
    ["line", "vertical", ["top", "bottom", "right"]],
    ["pill", "horizontal", all],
    ["pill", "vertical", all],
  ] as const)(
    "stands at the selected tab as a %s in a %s list, and goes to the next",
    async (row) => {
      const [variant, orientation, sides] = row;
      const page = await tabsPage({ initial: "two", tabs: { variant, orientation } });
      const root = page.root();
      still(root);
      await expect.poll(() => "indicator" in root.dataset).toBe(true);
      expect(off(root, sides)).toBeLessThanOrEqual(1);
      await userEvent.click(page.tab("Three"));
      await expect.poll(() => off(root, sides)).toBeLessThanOrEqual(1);
      const mark = part(root, "tabs.indicator");
      expect(mark.getAttribute("aria-hidden")).toBe("true");
      const thin = variant === "line" ? (orientation === "horizontal" ? "height" : "width") : null;
      if (thin) expect(mark.getBoundingClientRect()[thin]).toBe(2);
    },
  );

  it("stands the list beside the panel in a vertical list, and over it otherwise", async () => {
    const across = await tabsPage({ tabs: { orientation: "vertical" } });
    const [panel] = across.panels();
    expect(panel?.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      across.list().getBoundingClientRect().right,
    );
    const down = await tabsPage();
    expect(down.panels().at(0)?.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      down.list().getBoundingClientRect().bottom,
    );
  });
});

describe("Tabs and the room it has", () => {
  const months = ["January", "February", "March", "April", "May", "June", "July"].map((name) => ({
    value: name,
    label: name,
  }));

  it("scrolls along its axis when the tabs do not fit, with the selected tab in view", async () => {
    const page = await tabsPage({ items: months, initial: "July", tabs: { class: "w-60" } });
    const list = page.list();
    await expect.poll(() => "scrolls" in list.dataset).toBe(true);
    expect(getComputedStyle(list).overflowX).toBe("auto");
    expect(new Set(page.tabs().map((tab) => tab.offsetTop)).size).toBe(1);
    const inView = (name: string): boolean =>
      page.tab(name).getBoundingClientRect().right <= list.getBoundingClientRect().right + 1 &&
      page.tab(name).getBoundingClientRect().left >= list.getBoundingClientRect().left - 1;
    await expect.poll(() => inView("July")).toBe(true);
    await expect
      .poll(() => Object.keys(list.dataset).filter((key) => key.startsWith("overflow")))
      .toEqual(["overflowLeft"]);
    page.set("January");
    await expect.poll(() => inView("January")).toBe(true);
    page.tab("January").focus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}");
    await expect.poll(() => inView("May")).toBe(true);
  });

  it("does not scroll, and clips nothing, when the tabs fit", async () => {
    const page = await tabsPage();
    const list = page.list();
    await expect.poll(() => "indicator" in page.root().dataset).toBe(true);
    expect("scrolls" in list.dataset).toBe(false);
    expect(getComputedStyle(list).overflowX).toBe("visible");
  });
});

describe("Tabs and the config", () => {
  it("takes its defaults from the config, and a variant a project added", async () => {
    const { render } = await import("vitest-browser-svelte");
    const { default: Configured } = await import("./tabs-configured.fixture.svelte");
    const screen = await render(Configured);
    const [first, second] = [...screen.container.querySelectorAll<HTMLElement>('[data-ui="tabs"]')];
    expect(first?.dataset).toMatchObject({ variant: "pill", orientation: "vertical", size: "sm" });
    expect(second?.dataset.variant).toBe("boxed");
    expect(second?.classList.contains("border-ui")).toBe(true);
  });
});
