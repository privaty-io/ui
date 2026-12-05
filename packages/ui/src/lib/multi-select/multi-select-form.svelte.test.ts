import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { formOf as hostOf } from "../field/hosts.fixture.js";
import { part, parts, pointerAway, still } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import {
  type Changed,
  Field,
  type FieldProps,
  fruits,
  multiPage,
  press,
} from "./multi-select.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

async function formOf(fields: Partial<FieldProps>[]) {
  const hosted = await hostOf(
    Field,
    fields.map((field) => ({ label: "Fruit", options: fruits, ...field })),
  );
  still(hosted.container);
  const roots = parts(hosted.container, "multi-select");
  const shown = (): string[][] =>
    roots.map((root) => parts(root, "tag.label").map((label) => label.textContent.trim()));
  return { ...hosted, roots, shown };
}

describe("MultiSelect in a form", () => {
  it("submits each value under the one name, in order, and nothing for none", async () => {
    const { onsend, press: pressButton } = await formOf([
      { name: "fruit", value: ["Cherry", "Kiwi", "Apple"] },
      { name: "none" },
      { name: "off", value: ["Apple"], disabled: true },
      { name: "locked", value: ["Banana"], readonly: true },
      { value: ["Apple"] },
    ]);
    await pressButton("Submit");
    expect(onsend).toHaveBeenCalledWith([
      ["fruit", "Cherry"],
      ["fruit", "Kiwi"],
      ["fruit", "Apple"],
      ["locked", "Banana"],
    ]);
  });

  it("returns to the value it mounted with, or to defaultValue, without reporting a change", async () => {
    const onvaluechange = vi.fn<Changed>();
    const {
      roots,
      press: pressButton,
      shown,
      bound,
    } = await formOf([
      { name: "a", value: ["Apple", "Cherry"], onvaluechange },
      { name: "b", value: ["Apple"], defaultValue: ["Banana"], onvaluechange },
      { name: "c", onvaluechange },
    ]);
    const removes = roots.map((root) => root.querySelector<HTMLElement>('[data-ui="tag.remove"]'));
    await userEvent.click(removes[0] ?? document.body);
    await userEvent.click(removes[1] ?? document.body);
    expect(shown()).toEqual([["Cherry"], [], []]);
    onvaluechange.mockClear();
    await pressButton("Reset");
    await expect.poll(shown).toEqual([["Apple", "Cherry"], ["Banana"], []]);
    await expect.poll(bound).toBe('[["Apple","Cherry"],["Banana"],[]]');
    expect(onvaluechange).not.toHaveBeenCalled();
  });
});

describe("MultiSelect and the keys in a form", () => {
  it("does not submit the form for a key that opens or chooses", async () => {
    const { onsend, roots } = await formOf([{ name: "fruit" }]);
    const trigger = part(roots[0] ?? document.body, "multi-select.trigger");
    trigger.focus();
    await press("{Enter}");
    await expect.poll(() => trigger.ariaExpanded).toBe("true");
    await press("{Enter}{Escape}");
    await expect.poll(() => trigger.ariaExpanded).toBe("false");
    expect(onsend).not.toHaveBeenCalled();
  });
});

describe("MultiSelect as a sheet", () => {
  it("stays open while options are chosen, with the label as its heading", async () => {
    const page = await multiPage({ select: { presentation: "sheet" } });
    await page.open();
    expect(page.surface()?.dataset.ui).toBe("sheet");
    expect(page.part("sheet.title")?.textContent.trim()).toBe("Fruit");
    const list = page.part("multi-select.listbox");
    await expect.poll(() => document.activeElement).toBe(list);
    await press("{ArrowDown}{Enter}{ArrowDown} ");
    expect(page.value()).toBe('["Apricot","Banana"]');
    await press("{Tab}");
    expect(page.value()).toBe('["Apricot","Banana"]');
    expect(page.isOpen()).toBe(true);
    await press("{Escape}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe('["Apricot","Banana"]');
    expect(document.activeElement).toBe(page.trigger);
  });

  it("offers to clear them all under the list, and keeps focus in the sheet when it has", async () => {
    const page = await multiPage({ initial: ["Apple"], select: { presentation: "sheet" } });
    await page.open();
    const action = page.part("multi-select.clear-action");
    expect(action?.textContent.trim()).toBe("Clear all");
    await userEvent.click(action ?? document.body);
    expect(page.value()).toBe("[]");
    expect(page.part("multi-select.clear-action")).toBeNull();
    expect(page.isOpen()).toBe(true);
    expect(document.activeElement).toBe(page.part("multi-select.listbox"));
  });

  it.for([{ clearable: false }, {}])(
    "has no such action with %o and nothing to clear",
    async (select) => {
      const initial = "clearable" in select ? ["Apple"] : [];
      const page = await multiPage({ initial, select: { presentation: "sheet", ...select } });
      await page.open();
      expect(page.part("multi-select.clear-action")).toBeNull();
    },
  );
});
