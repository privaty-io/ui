import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { cancel, formOf as hostOf } from "../field/hosts.fixture.js";
import { part, parts, pointerAway, stage, still } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { Field, type FieldProps, fruits } from "./select.fixture.js";

type Change = NonNullable<FieldProps["onvaluechange"]>;

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

async function formOf(fields: Partial<FieldProps>[], more?: { onreset?: (event: Event) => void }) {
  const hosted = await hostOf(
    Field,
    fields.map((field) => ({ options: fruits, ...field })),
    more,
  );
  still(hosted.container);
  const roots = parts(hosted.container, "select");
  /** Opens the select at `index` and presses the row with this label. */
  const choose = async (index: number, label: string): Promise<void> => {
    const root = roots[index] ?? document.body;
    await userEvent.click(part(root, "select.trigger"));
    const rows = [...root.querySelectorAll<HTMLElement>('[role="option"]')];
    const row = rows.find((candidate) => candidate.textContent.trim() === label);
    await userEvent.click(row ?? document.body);
  };
  const shown = (): string[] => roots.map((root) => part(root, "select.value").textContent.trim());
  return { ...hosted, roots, choose, shown };
}

describe("Select in a form", () => {
  it("submits its value under its name, and an empty string while nothing is chosen", async () => {
    const { onsend, press, choose, roots } = await formOf([
      { name: "fruit", value: "Apple" },
      { name: "none" },
      { name: "gone", value: "Kiwi" },
      { name: "off", value: "Apple", disabled: true },
      { name: "locked", value: "Cherry", readonly: true },
      { value: "Apple" },
    ]);
    await choose(0, "Banana");
    await press("Submit");
    expect(onsend).toHaveBeenCalledWith([
      ["fruit", "Banana"],
      ["none", ""],
      ["gone", "Kiwi"],
      ["locked", "Cherry"],
    ]);
    expect(roots[5]?.querySelector('input[type="hidden"]')).toBeNull();
  });

  it("submits a number as its text", async () => {
    const { onsend, press } = await hostOf(Field as never, [
      { name: "id", options: [1, 2, 3], value: 2 } as never,
    ]);
    await press("Submit");
    expect(onsend).toHaveBeenCalledWith([["id", "2"]]);
  });

  it("does not submit the form for a key that opens or chooses", async () => {
    const { onsend, roots } = await formOf([{ name: "fruit" }]);
    const trigger = part(roots[0] ?? document.body, "select.trigger");
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => trigger.ariaExpanded).toBe("true");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect.poll(() => trigger.ariaExpanded).toBe("false");
    expect(onsend).not.toHaveBeenCalled();
  });
});

describe("Select and a form it names", () => {
  it("belongs to the form it names, wherever it stands", async () => {
    const { container } = await stage(Field, [
      { label: "Fruit", options: fruits, name: "fruit", form: "order", value: "Apple" },
    ]);
    const form = document.createElement("form");
    form.id = "order";
    container.after(form);
    expect([...new FormData(form)]).toEqual([["fruit", "Apple"]]);
    expect(container.querySelector<HTMLInputElement>('input[type="hidden"]')?.form).toBe(form);
    form.remove();
  });
});

describe("Select and a form reset", () => {
  it("returns to the value it mounted with, or to defaultValue, without reporting a change", async () => {
    const onvaluechange = vi.fn<Change>();
    const { bound, press, choose, shown } = await formOf([
      { name: "a", value: "Apple", onvaluechange },
      { name: "b", value: "Apple", defaultValue: "Cherry", onvaluechange },
      { name: "c", onvaluechange },
      { name: "d", value: "Apple", defaultValue: null, onvaluechange },
    ]);
    await choose(0, "Banana");
    await choose(2, "Banana");
    expect(onvaluechange).toHaveBeenCalledTimes(2);
    onvaluechange.mockClear();
    await press("Reset");
    await expect.poll(shown).toEqual(["Apple", "Cherry", "Select…", "Select…"]);
    await expect.poll(bound).toBe('["Apple","Cherry",null,null]');
    expect(onvaluechange).not.toHaveBeenCalled();
  });

  it("submits the value it went back to", async () => {
    const { onsend, press, choose, shown } = await formOf([{ name: "a", value: "Apple" }]);
    await choose(0, "Cherry");
    await press("Reset");
    await expect.poll(shown).toEqual(["Apple"]);
    await press("Submit");
    expect(onsend).toHaveBeenCalledWith([["a", "Apple"]]);
  });

  it("stays as it is when the reset is cancelled", async () => {
    const { bound, press, choose, shown } = await formOf([{ name: "a", value: "Apple" }], {
      onreset: cancel,
    });
    await choose(0, "Cherry");
    await press("Reset");
    expect(shown()).toEqual(["Cherry"]);
    expect(bound()).toBe('["Cherry"]');
  });
});

describe("Select and the reset of a form it names", () => {
  it("goes back with the form it names", async () => {
    const { container } = await stage(Field, [
      { label: "Fruit", options: fruits, name: "fruit", form: "elsewhere", value: "Apple" },
    ]);
    still(container);
    const form = document.createElement("form");
    form.id = "elsewhere";
    container.after(form);
    await userEvent.click(part(container, "select.trigger"));
    const cherry = [...container.querySelectorAll<HTMLElement>('[role="option"]')].at(-1);
    await userEvent.click(cherry ?? document.body);
    expect([...new FormData(form)]).toEqual([["fruit", "Cherry"]]);
    form.reset();
    await expect.poll(() => [...new FormData(form)]).toEqual([["fruit", "Apple"]]);
    form.remove();
  });
});
