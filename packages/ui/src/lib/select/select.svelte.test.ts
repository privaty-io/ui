import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { nameOf, pointerAway, silence } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { selectPage, type Changed, type Opened } from "./select.fixture.js";

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await pointerAway();
});

describe("Select, its trigger", () => {
  it("is no button, named by its label, and takes the focus for a press on the label", async () => {
    const page = await selectPage();
    // VoiceOver reads the value of a button with the combobox role cut short. A `<div>`
    // takes no label's `for`: the label names it by id.
    const label = page.root.querySelector("label");
    expect([page.trigger.tagName, page.trigger.tabIndex]).toEqual(["DIV", 0]);
    expect([label?.htmlFor, nameOf(page.trigger)]).toEqual(["", "Fruit"]);
    // As a native select does it: the focus, and nothing opens.
    await userEvent.click(label as HTMLElement);
    expect([document.activeElement, page.isOpen()]).toEqual([page.trigger, false]);
  });
});

describe("Select, closed", () => {
  it("is a field: label, box, description and error, with the id on the trigger", async () => {
    const page = await selectPage({
      select: { id: "fruit", description: "Pick one", error: "Required" },
    });
    expect(page.trigger.id).toBe("fruit");
    expect(page.part("field.description")?.textContent.trim()).toBe("Pick one");
    expect(page.part("field.error")?.textContent.trim()).toBe("Required");
    expect("invalid" in page.root.dataset).toBe(true);
    expect(page.part("select.control")?.contains(page.trigger)).toBe(true);
  });

  it("shows the placeholder while nothing is chosen: its own, or the one from config", async () => {
    const page = await selectPage();
    const value = page.part("select.value");
    expect(value?.textContent.trim()).toBe("Select…");
    expect("placeholder" in (value?.dataset ?? {})).toBe(true);
    await page.rerender({ select: { placeholder: "Any fruit" } });
    expect(page.part("select.value")?.textContent.trim()).toBe("Any fruit");
  });

  it("shows the label of the chosen option, and follows a value set from outside", async () => {
    const page = await selectPage({ initial: "Banana" });
    const value = page.part("select.value");
    expect(value?.textContent.trim()).toBe("Banana");
    expect("placeholder" in (value?.dataset ?? {})).toBe(false);
    page.set("Cherry");
    await expect.poll(() => value?.textContent.trim()).toBe("Cherry");
    page.set(null);
    await expect.poll(() => value?.textContent.trim()).toBe("Select…");
  });

  it("keeps a value that matches no option, shows as empty, and resolves when the option comes", async () => {
    const page = await selectPage({ initial: "Kiwi" });
    expect(page.part("select.value")?.textContent.trim()).toBe("Select…");
    expect(page.value()).toBe('"Kiwi"');
    await page.rerender({ initial: "Kiwi", select: { options: ["Kiwi", "Lime"] } });
    expect(page.part("select.value")?.textContent.trim()).toBe("Kiwi");
  });

  it("warns in development about two options with one value", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await selectPage({ select: { options: ["One", "Two", "One"] } });
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('more than one option has the value "One"'),
    );
  });
});

describe("Select, opening and choosing", () => {
  it("opens for a press on the trigger and closes for the next one", async () => {
    const page = await selectPage();
    await page.open();
    expect(page.listed()).toEqual(["Apple", "Apricot", "Banana", "Blueberry", "Cherry"]);
    expect(page.trigger.ariaExpanded).toBe("true");
    await userEvent.click(page.trigger);
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.trigger.ariaExpanded).toBe("false");
  });

  it("opens for a press anywhere on the box", async () => {
    const page = await selectPage();
    const box = page.part("select.control") ?? document.body;
    const { width, height } = box.getBoundingClientRect();
    // On the chevron, which takes no press of its own.
    await userEvent.click(box, { position: { x: width - 14, y: height / 2 } });
    await expect.poll(() => page.isOpen()).toBe(true);
  });

  it("sets the value for a press on a row, closes, and leaves focus on the trigger", async () => {
    const onvaluechange = vi.fn<Changed>();
    const onvaluecommit = vi.fn<Changed>();
    const onopenchange = vi.fn<Opened>();
    const page = await selectPage({ select: { onvaluechange, onvaluecommit, onopenchange } });
    await page.open();
    await userEvent.click(page.row("Banana"));
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe('"Banana"');
    const detail = { option: { value: "Banana", label: "Banana" } };
    expect(onvaluechange).toHaveBeenCalledExactlyOnceWith("Banana", detail);
    expect(onvaluecommit).toHaveBeenCalledExactlyOnceWith("Banana", detail);
    expect(onopenchange.mock.calls).toEqual([
      [true, { reason: "trigger" }],
      [false, { reason: "select" }],
    ]);
    expect(document.activeElement).toBe(page.trigger);
  });
});

describe("Select, what it reports", () => {
  it("only closes for the row that is already chosen", async () => {
    const onvaluechange = vi.fn<Changed>();
    const page = await selectPage({ initial: "Apple", select: { onvaluechange } });
    await page.open();
    expect(page.selected()).toEqual(["Apple"]);
    await userEvent.click(page.row("Apple"));
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(onvaluechange).not.toHaveBeenCalled();
  });

  it("fires nothing for a value or a state set from outside", async () => {
    const onvaluechange = vi.fn<Changed>();
    const onopenchange = vi.fn<Opened>();
    const page = await selectPage({ select: { onvaluechange, onopenchange } });
    page.set("Cherry");
    page.setOpen(true);
    await expect.poll(() => page.isOpen()).toBe(true);
    expect(page.active()).toBe("Cherry");
    page.setOpen(false);
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(onvaluechange).not.toHaveBeenCalled();
    expect(onopenchange).not.toHaveBeenCalled();
  });

  it("stays as it is when the binding refuses", async () => {
    const onopenchange = vi.fn<Opened>();
    const page = await selectPage({ refuse: true, select: { onopenchange } });
    await userEvent.click(page.trigger);
    expect(page.isOpen()).toBe(false);
    expect(onopenchange).not.toHaveBeenCalled();
  });
});

const options = [
  { value: "a", label: "Alpha", description: "The first" },
  { label: "Greek", options: ["Beta", { value: "g", label: "Gamma", disabled: true }] },
  "Delta",
];

describe("Select, the rows", () => {
  it("lists bare values, options and groups, a group under its label", async () => {
    const page = await selectPage({ select: { options } });
    await page.open();
    expect(page.rows().map((row) => row.textContent.replaceAll(/\s+/gu, " ").trim())).toEqual([
      "Alpha The first",
      "Beta",
      "Gamma",
      "Delta",
    ]);
    const group = page.part("select.group");
    expect(group?.role).toBe("group");
    expect(group?.querySelectorAll('[role="option"]')).toHaveLength(2);
    const label = page.part("select.group-label");
    expect(group?.getAttribute("aria-labelledby")).toBe(label?.id);
    expect(label?.textContent.trim()).toBe("Greek");
  });
});

describe("Select, the active row", () => {
  it("starts on the chosen row, and on the first enabled one when nothing is chosen", async () => {
    const page = await selectPage({ initial: "Delta", select: { options } });
    await page.open();
    expect(page.active()).toBe("Delta");
    await userEvent.click(page.trigger);
    page.set(null);
    await page.open();
    expect(page.active()).toBe("Alpha The first");
  });

  it("makes the row under a moving pointer the active one, and no disabled row", async () => {
    const page = await selectPage({ select: { options } });
    await page.open();
    await userEvent.hover(page.row("Beta"));
    await expect.poll(() => page.active()).toBe("Beta");
    await userEvent.hover(page.row("Gamma"));
    expect(page.active()).toBe("Beta");
    expect("keyboard" in (page.part("select.listbox")?.dataset ?? {})).toBe(false);
  });

  it("does not choose a disabled row", async () => {
    const page = await selectPage({ select: { options } });
    await page.open();
    expect(page.row("Gamma").ariaDisabled).toBe("true");
    await userEvent.click(page.row("Gamma"), { force: true });
    expect(page.isOpen()).toBe(true);
    expect(page.value()).toBe("null");
  });

  it("keeps the active row when the options change, if it is still there", async () => {
    const page = await selectPage({ initial: "Cherry" });
    await page.open();
    await page.rerender({ initial: "Cherry", select: { options: ["Cherry", "Date", "Elder"] } });
    expect(page.active()).toBe("Cherry");
    await page.rerender({ initial: "Cherry", select: { options: ["Date", "Elder"] } });
    await expect.poll(() => page.active()).toBe("Date");
  });
});
