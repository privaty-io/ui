import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { byId, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { named, press, selectPage, type Changed } from "./select.fixture.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

describe("Select, clearing", () => {
  it("has a button for it while something is chosen, which is no tab stop", async () => {
    const onvaluechange = vi.fn<Changed>();
    const onvaluecommit = vi.fn<Changed>();
    const page = await selectPage({ initial: "Banana", select: { onvaluechange, onvaluecommit } });
    const clear = page.part("select.clear");
    expect(clear?.getAttribute("aria-label")).toBe("Clear selection");
    expect(clear?.tabIndex).toBe(-1);
    await userEvent.click(clear ?? document.body);
    expect(page.value()).toBe("null");
    expect(page.part("select.clear")).toBeNull();
    expect(page.isOpen()).toBe(false);
    expect(document.activeElement).toBe(page.trigger);
    expect(onvaluechange).toHaveBeenCalledExactlyOnceWith(null, { option: null });
    expect(onvaluecommit).toHaveBeenCalledExactlyOnceWith(null, { option: null });
  });

  it.for(["{Backspace}", "{Delete}"])(
    "clears for %s on the trigger, which says so",
    async (key) => {
      const page = await selectPage({ initial: "Banana" });
      expect(page.trigger.getAttribute("aria-keyshortcuts")).toBe("Backspace Delete");
      page.trigger.focus();
      await press(key);
      expect(page.value()).toBe("null");
      expect(page.isOpen()).toBe(false);
      expect(page.trigger.hasAttribute("aria-keyshortcuts")).toBe(false);
    },
  );
});

describe("Select, when it cannot be cleared", () => {
  it.for([
    [{ required: true }, "required"],
    [{ clearable: false }, "not clearable"],
    [{ readonly: true }, "read-only"],
    [{ disabled: true }, "disabled"],
  ] as const)("is not offered with %o (%s)", async ([select]) => {
    const page = await selectPage({ initial: "Banana", select });
    expect(page.part("select.clear")).toBeNull();
    expect(page.trigger.hasAttribute("aria-keyshortcuts")).toBe(false);
    // Nothing gives a disabled select the focus: its trigger is no tab stop.
    if (!("disabled" in select)) {
      page.trigger.focus();
      await press("{Backspace}");
    }
    expect(page.value()).toBe('"Banana"');
  });

  it("can be asked for where the field is required", async () => {
    const page = await selectPage({
      initial: "Banana",
      select: { required: true, clearable: true },
    });
    expect(page.part("select.clear")).not.toBeNull();
  });
});

describe("Select, states", () => {
  it("cannot be focused or opened while disabled", async () => {
    const page = await selectPage({ initial: "Banana", select: { disabled: true } });
    // A `<div>` has no disabled state: it says so, and is no tab stop.
    expect([page.trigger.getAttribute("aria-disabled"), page.trigger.tabIndex]).toEqual([
      "true",
      -1,
    ]);
    expect("disabled" in page.root.dataset).toBe(true);
    await userEvent.click(page.trigger, { force: true });
    expect(page.isOpen()).toBe(false);
    page.setOpen(true);
    await expect.poll(() => page.state()).toContain("false");
    expect(page.isOpen()).toBe(false);
  });

  it("can be focused while read-only, and does not open", async () => {
    const page = await selectPage({ initial: "Banana", select: { readonly: true } });
    expect(page.trigger.hasAttribute("aria-disabled")).toBe(false);
    expect(page.trigger.getAttribute("aria-readonly")).toBe("true");
    await userEvent.click(page.trigger);
    expect(document.activeElement).toBe(page.trigger);
    await press("{Enter}");
    await press("{ArrowDown}");
    await press("c");
    expect(page.isOpen()).toBe(false);
    expect(page.value()).toBe('"Banana"');
  });

  it("closes when it becomes disabled while open", async () => {
    const page = await selectPage();
    await page.open();
    await page.rerender({ select: { disabled: true } });
    await expect.poll(() => page.isOpen()).toBe(false);
  });
});

describe("Select, what it says to assistive technology", () => {
  it("says that it is required and invalid, and is described by its texts", async () => {
    const page = await selectPage({
      select: { required: true, error: "Choose one", description: "Any will do" },
    });
    expect(page.trigger.getAttribute("aria-required")).toBe("true");
    expect(page.trigger.getAttribute("aria-invalid")).toBe("true");
    const described = (page.trigger.getAttribute("aria-describedby") ?? "").split(" ");
    const said = described.map((id) => byId(id)?.textContent.trim());
    expect(said).toHaveLength(2);
    expect(said).toEqual(expect.arrayContaining(["Any will do", "Choose one"]));
  });

  it("is a combobox that owns a listbox, named by the label", async () => {
    const page = await selectPage({ initial: "Banana" });
    expect(page.trigger.role).toBe("combobox");
    expect(page.trigger.getAttribute("aria-haspopup")).toBe("listbox");
    expect(page.trigger.ariaExpanded).toBe("false");
    expect(page.trigger.hasAttribute("aria-controls")).toBe(false);
    expect(named(page.trigger, "aria-labelledby")).toBe(page.root.querySelector("label"));
    await page.open();
    const list = page.part("select.listbox");
    expect(named(page.trigger, "aria-controls")).toBe(list);
    expect(list?.role).toBe("listbox");
    expect(named(list, "aria-labelledby")?.textContent.trim()).toBe("Fruit");
    expect(page.surface()?.hasAttribute("role")).toBe(false);
    expect(page.rows().map((row) => row.ariaSelected)).toEqual([
      "false",
      "false",
      "true",
      "false",
      "false",
    ]);
    const check = page.row("Banana").querySelector('[data-ui="select.option-check"]');
    expect(check?.getAttribute("aria-hidden")).toBe("true");
    expect(check?.querySelector("svg")).not.toBeNull();
    expect(page.part("select.chevron")?.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("Select, names and focus", () => {
  it("takes a name of the consumer's own where it has no label", async () => {
    const page = await selectPage({ select: { label: undefined, "aria-label": "Fruit to send" } });
    expect(page.trigger.getAttribute("aria-label")).toBe("Fruit to send");
    await page.open();
    expect(page.part("select.listbox")?.getAttribute("aria-label")).toBe("Fruit to send");
  });

  it("moves focus to the trigger when asked", async () => {
    const page = await selectPage({ select: { id: "asked" } });
    const ref = page.container.querySelector<HTMLElement>("#asked");
    ref?.focus();
    expect(document.activeElement).toBe(page.trigger);
  });
});

describe("Select with a floating label", () => {
  it("rests in the value's place while empty and closed, and floats otherwise", async () => {
    const page = await selectPage({
      select: { labelPlacement: "floating", placeholder: "Any" },
    });
    const floated = (): boolean => "floated" in page.root.dataset;
    expect(floated()).toBe(false);
    expect(page.part("select.value")?.textContent.trim()).toBe("");
    await page.open();
    expect(floated()).toBe(true);
    expect(page.part("select.value")?.textContent.trim()).toBe("Any");
    await press("{Escape}");
    await expect.poll(() => page.isOpen()).toBe(false);
    page.trigger.blur();
    await expect.poll(floated).toBe(false);
    page.set("Cherry");
    await expect.poll(floated).toBe(true);
  });
});
