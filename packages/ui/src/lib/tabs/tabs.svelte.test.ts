import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { byId, pointerAway, silence, stage, text } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Tab from "./tab.svelte";
import { type Changed, tabsPage } from "./tabs.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("Tabs", () => {
  it("is a list of tabs in the order they are written, with the selected tab's panel after it", async () => {
    const page = await tabsPage({ initial: "two" });
    const list = page.list();
    expect(list.getAttribute("role")).toBe("tablist");
    expect(list.getAttribute("aria-orientation")).toBe("horizontal");
    expect(list.getAttribute("aria-label")).toBe("Sections");
    expect(page.tabs().map((tab) => [tab.getAttribute("role"), tab.parentElement])).toEqual(
      Array.from({ length: 3 }, () => ["tab", list]),
    );
    expect(page.labels()).toEqual(["One", "Two", "Three"]);
    expect(page.selected()).toEqual(["Two"]);
    expect(page.stops()).toEqual([-1, 0, -1]);
    const [panel] = page.panels();
    expect(page.panels()).toHaveLength(1);
    expect(panel?.getAttribute("role")).toBe("tabpanel");
    expect(panel?.previousElementSibling).toBe(list);
    expect(byId(panel?.getAttribute("aria-labelledby"))).toBe(page.tab("Two"));
    expect(page.tabs().map((tab) => byId(tab.getAttribute("aria-controls")))).toEqual([
      null,
      panel,
      null,
    ]);
    expect(page.root().dataset).toMatchObject({ orientation: "horizontal", variant: "line" });
  });

  it("shows the first enabled tab for no value and for one that names none, and writes nothing", async () => {
    const items = [
      { value: "one", label: "One", disabled: true },
      { value: "two", label: "Two" },
      { value: "three", label: "Three" },
    ];
    const page = await tabsPage({ items });
    expect(page.selected()).toEqual(["Two"]);
    expect(page.showing()).toEqual(["Panel Two"]);
    page.set("three");
    await expect.poll(page.selected).toEqual(["Three"]);
    page.set("gone");
    await expect.poll(page.selected).toEqual(["Two"]);
    page.set("one");
    await expect.poll(() => page.value()).toBe('"one"');
    expect(page.selected()).toEqual(["Two"]);
  });
});

describe("Tabs and its value", () => {
  it("selects with a press and reports it once, and nothing for a tab that is selected or disabled", async () => {
    const onvaluechange = vi.fn<Changed>();
    const items = [
      { value: 1, label: "One" },
      { value: 2, label: "Two" },
      { value: 3, label: "Three", disabled: true },
    ];
    const page = await tabsPage({ items, onvaluechange });
    await userEvent.click(page.tab("Two"));
    await userEvent.click(page.tab("Two"));
    expect(page.tab("Three").getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(page.tab("Three"), { force: true });
    expect(page.selected()).toEqual(["Two"]);
    expect(document.activeElement).toBe(page.tab("Two"));
    expect(page.value()).toBe("2");
    expect(onvaluechange.mock.calls).toEqual([[2, {}]]);
    page.set(1);
    await expect.poll(page.selected).toEqual(["One"]);
    expect(onvaluechange).toHaveBeenCalledTimes(1);
  });
});

describe("Tabs and its panels", () => {
  it("takes a panel out of the page when its tab is left, and what was in it with it", async () => {
    const page = await tabsPage({ content: "field" });
    await userEvent.fill(page.container.querySelector("input") as HTMLElement, "kept?");
    await userEvent.click(page.tab("Two"));
    expect(page.showing()).toEqual(["Panel Two"]);
    await userEvent.click(page.tab("One"));
    expect(page.container.querySelector("input")?.value).toBe("");
  });

  it("keeps every panel in the page with keepMounted, the others hidden, and what was in them", async () => {
    const page = await tabsPage({ content: "field", tabs: { keepMounted: true } });
    expect(page.panels().map((panel) => panel.hidden)).toEqual([false, true, true]);
    expect(page.tabs().map((tab) => byId(tab.getAttribute("aria-controls")))).toEqual(
      page.panels(),
    );
    await userEvent.fill(page.container.querySelector("input") as HTMLElement, "kept");
    await userEvent.click(page.tab("Two"));
    expect(page.showing()).toEqual(["Panel Two"]);
    expect(page.panels().at(0)?.getClientRects()).toHaveLength(0);
    await userEvent.click(page.tab("One"));
    expect(page.container.querySelector("input")?.value).toBe("kept");
  });

  it("is a tab stop itself where it holds none, and not where it holds one", async () => {
    const bare = await tabsPage();
    expect(bare.panels().at(0)?.tabIndex).toBe(0);
    const held = await tabsPage({ content: "button" });
    await expect.poll(() => held.panels().at(0)?.hasAttribute("tabindex")).toBe(false);
    await userEvent.click(held.tab("Two"));
    await expect.poll(() => held.panels().at(0)?.hasAttribute("tabindex")).toBe(false);
  });
});

describe("Tabs whose tabs come and go", () => {
  const one = { value: "one", label: "One" };
  const two = { value: "two", label: "Two" };
  const three = { value: "three", label: "Three" };

  it("puts a tab that is added where it is written, for the list, the keys and the first shown", async () => {
    const page = await tabsPage({ items: [two, three] });
    page.relist([one, two, { value: "mid", label: "Mid" }, three]);
    await expect.poll(page.labels).toEqual(["One", "Two", "Mid", "Three"]);
    await expect.poll(page.selected).toEqual(["One"]);
    expect(page.value()).toBe("null");
    page.tab("Two").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(page.selected()).toEqual(["Mid"]);
  });

  it("shows the first enabled tab when the selected one goes, and keeps the value", async () => {
    const page = await tabsPage({ items: [one, two, three], initial: "two" });
    page.relist([one, three]);
    await expect.poll(page.selected).toEqual(["One"]);
    expect(page.showing()).toEqual(["Panel One"]);
    expect(page.value()).toBe('"two"');
  });

  it("uses the first of two tabs with one value, and says so", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const page = await tabsPage({ items: [one, { ...one, label: "Again", id: "again" }, two] });
    expect(page.labels()).toEqual(["One", "Two"]);
    expect(page.panels()).toHaveLength(1);
    expect(warn.mock.calls.flat().join(" ")).toContain('more than one tab has the value "one"');
  });

  it("renders nothing outside a Tabs, and says so", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const { container } = await stage(Tab, [{ value: "a", label: "Alone", children: text("x") }]);
    expect(container.querySelector("button, [role='tabpanel']")).toBeNull();
    expect(warn.mock.calls.flat().join(" ")).toContain("used outside a Tabs");
  });
});
