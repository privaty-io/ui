import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import {
  announced,
  announcerReady,
  byId,
  clearAnnouncements,
  pointerAway,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { type Changed, multiPage, type Opened } from "./multi-select.fixture.js";

beforeAll(announcerReady);

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  clearAnnouncements();
  await pointerAway();
});

describe("MultiSelect, its value", () => {
  it("reads no value as none, and shows a tag for each in the order they were chosen", async () => {
    const page = await multiPage();
    expect(page.tags()).toEqual([]);
    expect(page.part("multi-select.placeholder")?.textContent.trim()).toBe("Select…");
    page.set(["Cherry", "Apple"]);
    await expect.poll(() => page.tags()).toEqual(["Cherry", "Apple"]);
    expect(page.part("multi-select.placeholder")).toBeNull();
    expect(page.trigger.textContent.trim()).toBe("Cherry, Apple");
  });

  it("adds a choice at the end, gives one up, and stays open", async () => {
    const page = await multiPage({ initial: ["Cherry"] });
    await page.open();
    await userEvent.click(page.row("Apple"));
    expect(page.value()).toBe('["Cherry","Apple"]');
    expect(page.selected()).toEqual(["Apple", "Cherry"]);
    await userEvent.click(page.row("Cherry"));
    expect(page.value()).toBe('["Apple"]');
    expect(page.isOpen()).toBe(true);
    expect(document.activeElement).toBe(page.trigger);
  });

  it("writes an empty list, never nothing", async () => {
    const page = await multiPage({ initial: ["Apple"] });
    await page.open();
    await userEvent.click(page.row("Apple"));
    expect(page.value()).toBe("[]");
  });
});

describe("MultiSelect, what it reports and what it keeps", () => {
  it("reports each change with the option and with what was done, and none made from outside", async () => {
    const onvaluechange = vi.fn<Changed>();
    const onvaluecommit = vi.fn<Changed>();
    const page = await multiPage({ initial: ["Apple"], select: { onvaluechange, onvaluecommit } });
    page.set(["Apple", "Cherry"]);
    await expect.poll(() => page.tags()).toEqual(["Apple", "Cherry"]);
    expect(onvaluechange).not.toHaveBeenCalled();
    await page.open();
    await userEvent.click(page.row("Banana"));
    await userEvent.click(page.row("Apple"));
    await userEvent.click(page.part("multi-select.clear") ?? document.body);
    expect(onvaluechange.mock.calls).toEqual([
      [
        ["Apple", "Cherry", "Banana"],
        { option: { value: "Banana", label: "Banana" }, action: "select" },
      ],
      [["Cherry", "Banana"], { option: { value: "Apple", label: "Apple" }, action: "deselect" }],
      [[], { option: null, action: "clear" }],
    ]);
    expect(onvaluecommit.mock.calls).toEqual(onvaluechange.mock.calls);
  });

  it("closes after each choice where it is told to", async () => {
    const onopenchange = vi.fn<Opened>();
    const page = await multiPage({ select: { closeOnSelect: true, onopenchange } });
    await page.open();
    await userEvent.click(page.row("Banana"));
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe('["Banana"]');
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "select" });
  });

  it("keeps a value that has no option, and gives it its tag when the option comes", async () => {
    const page = await multiPage({ initial: ["Kiwi", "Apple"] });
    expect(page.tags()).toEqual(["Apple"]);
    await page.rerender({ initial: ["Kiwi", "Apple"], select: { options: ["Apple", "Kiwi"] } });
    expect(page.tags()).toEqual(["Kiwi", "Apple"]);
    expect(page.value()).toBe('["Kiwi","Apple"]');
  });
});

describe("MultiSelect, the tags in its box", () => {
  it("takes a tag away with its button, keeps focus on the trigger and stays closed", async () => {
    const page = await multiPage({ initial: ["Apple", "Banana"] });
    await userEvent.click(page.remover("Apple"));
    expect(page.value()).toBe('["Banana"]');
    expect(page.isOpen()).toBe(false);
    expect(document.activeElement).toBe(page.trigger);
    await expect.poll(() => announced()).toContain("1 selected");
  });

  it("opens for a press on a tag, as for one anywhere on the box", async () => {
    const page = await multiPage({ initial: ["Apple"] });
    const label = page.container.querySelector('[data-ui="tag.label"]');
    const at = label?.getBoundingClientRect();
    await userEvent.click(document.body, {
      position: { x: (at?.left ?? 0) + 4, y: (at?.top ?? 0) + 4 },
    });
    await expect.poll(() => page.isOpen()).toBe(true);
  });

  it("clears everything with its button, and says that nothing is left", async () => {
    const page = await multiPage({ initial: ["Apple", "Banana"] });
    await userEvent.click(page.part("multi-select.clear") ?? document.body);
    expect(page.value()).toBe("[]");
    expect(page.part("multi-select.clear")).toBeNull();
    expect(document.activeElement).toBe(page.trigger);
    await expect.poll(() => announced()).toContain("0 selected");
  });
});

describe("MultiSelect, the buttons in its box", () => {
  it.for([
    ["not clearable", { clearable: false }, true],
    ["read-only", { readonly: true }, false],
    ["disabled", { disabled: true }, false],
  ] as const)("has no clear button while %s", async ([, select, removable]) => {
    const page = await multiPage({ initial: ["Apple"], select });
    expect(page.part("multi-select.clear")).toBeNull();
    expect(page.part("tag.remove") !== null).toBe(removable);
  });

  it("keeps its buttons out of the tab order, and says which key removes", async () => {
    const page = await multiPage({ initial: ["Apple"] });
    expect(page.remover("Apple").tabIndex).toBe(-1);
    expect(page.part("multi-select.clear")?.tabIndex).toBe(-1);
    expect(page.trigger.getAttribute("aria-keyshortcuts")).toBe("Backspace");
    await userEvent.click(page.remover("Apple"));
    expect(page.trigger.hasAttribute("aria-keyshortcuts")).toBe(false);
  });

  it("draws the content of a tag with the consumer's snippet, and names its button by it", async () => {
    const page = await multiPage({ initial: ["Apple"], custom: true });
    expect(page.get("chip").textContent).toBe("#Apple");
    const named = page.remover("#Apple").getAttribute("aria-labelledby")?.split(" ") ?? [];
    const name = named.map((id) => byId(id)?.textContent.trim()).join(" ");
    expect(name).toBe("Remove #Apple");
  });
});
