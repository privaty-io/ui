import Plus from "@lucide/svelte/icons/plus";
import { createRawSnippet } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { ChoiceOptionArgs } from "../collection/choice.js";
import type { OptionItem } from "../collection/types.js";
import { byId, nameOf, part, parts, pointerAway, silence } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Bound from "./checkbox-group-bound.fixture.svelte";
import {
  boxesOf,
  boxOf,
  checkboxGroups,
  checkedOf,
  type Entry,
  exports,
  type GroupProps,
  shown,
} from "./checkbox-group.fixture.js";

type Change = NonNullable<GroupProps["onvaluechange"]>;

const mixed: Entry[] = [
  "Plain",
  { value: "ham", label: "Ham", description: "Smoked", icon: Plus },
  { label: "Greens", options: ["Rocket", { value: "basil", label: "Basil", disabled: true }] },
];

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("CheckboxGroup", () => {
  it("is a group named by its label, with a native checkbox for each option", async () => {
    const [root] = await checkboxGroups([
      { id: "top", description: "Any number", value: ["Olives"] },
    ]);
    const boxes = boxesOf(root);
    expect(root.getAttribute("role")).toBe("group");
    expect(root.id).toBe("top");
    expect(root.getAttribute("aria-labelledby")).toBe(part(root, "field.label").id);
    expect(root.getAttribute("aria-describedby")).toBe("top-description");
    expect(boxes.map((box) => box.type)).toEqual(["checkbox", "checkbox", "checkbox"]);
    expect(boxes.map((box) => box.id)).toEqual(["top-0", "top-1", "top-2"]);
    expect(boxes.map((input) => nameOf(input))).toEqual(["Ham", "Olives", "Onion"]);
    expect(boxes.some((box) => box.hasAttribute("name"))).toBe(false);
    expect(checkedOf(root)).toEqual([false, true, false]);
    expect(root.querySelector('input[type="hidden"]')).toBeNull();
  });

  it("takes bare values, options with more to say, and groups of options", async () => {
    const [root] = await checkboxGroups([{ options: mixed }]);
    const ham = boxOf(root, "Ham");
    const described = byId(ham.getAttribute("aria-describedby"));
    const group = part(root, "checkbox-group.group");
    expect(boxesOf(root).map((input) => nameOf(input))).toEqual([
      "Plain",
      "Ham",
      "Rocket",
      "Basil",
    ]);
    expect(described?.textContent).toBe("Smoked");
    expect(
      ham
        .closest('[data-ui="checkbox-group.item"]')
        ?.querySelector('[data-ui="checkbox-group.item-icon"]'),
    ).toBeInstanceOf(SVGElement);
    expect(boxOf(root, "Plain").hasAttribute("aria-describedby")).toBe(false);
    expect(group.getAttribute("role")).toBe("group");
    expect(nameOf(group)).toBe("Greens");
    expect(boxesOf(group).map((input) => nameOf(input))).toEqual(["Rocket", "Basil"]);
  });
});

describe("CheckboxGroup, the row of an option", () => {
  // No label is around a box: NVDA with Firefox says "clickable" before one that is.
  it("ties the text of each option to its box with a label beside it", async () => {
    const [root] = await checkboxGroups([{ options: mixed }]);
    const items = parts(root, "checkbox-group.item");
    const boxes = boxesOf(root);
    expect(items.map((item) => item.tagName)).toEqual(["DIV", "DIV", "DIV", "DIV"]);
    expect(boxes.map((box) => box.closest("label"))).toEqual([null, null, null, null]);
    expect(
      items.map((item, index) => {
        const label = part(item, "checkbox-group.item-label") as HTMLLabelElement;
        return label.tagName === "LABEL" && label.htmlFor === boxes.at(index)?.id;
      }),
    ).toEqual([true, true, true, true]);
  });

  it("takes a press anywhere on the row of an option", async () => {
    const [root] = await checkboxGroups([{ options: mixed }]);
    const items = parts(root, "checkbox-group.item");
    const row = items[1].getBoundingClientRect();
    const described = part(items[1], "checkbox-group.item-description").getBoundingClientRect();
    await userEvent.click(part(items[1], "checkbox-group.item-label"));
    expect(checkedOf(root)).toEqual([false, true, false, false]);
    // The description is no part of the label, and lets the press through to the row.
    await userEvent.click(items[1], {
      position: { x: described.left - row.left + 4, y: described.top - row.top + 4 },
    });
    await userEvent.click(part(items[0], "checkbox-group.item-label"));
    expect(checkedOf(root)).toEqual([true, false, false, false]);
  });
});

describe("CheckboxGroup and its value", () => {
  it("lists the chosen options in the order of the options, and keeps values it does not know", async () => {
    const screen = await render(Bound, { initial: ["Zed", "Onion"] });
    const root = part(screen.container, "checkbox-group");
    expect(checkedOf(root)).toEqual([false, false, true]);
    await userEvent.click(boxOf(root, "Ham"));
    expect(shown(screen.container)).toBe('["Ham","Onion","Zed"]');
    await userEvent.click(boxOf(root, "Onion"));
    expect(shown(screen.container)).toBe('["Ham","Zed"]');
  });

  it("reads undefined as nothing chosen, and writes a list", async () => {
    const screen = await render(Bound);
    const root = part(screen.container, "checkbox-group");
    expect(checkedOf(root)).toEqual([false, false, false]);
    expect(root.dataset.filled).toBeUndefined();
    await userEvent.click(boxOf(root, "Olives"));
    expect(shown(screen.container)).toBe('["Olives"]');
    expect(root.dataset.filled).toBe("");
  });

  it("reports the option that was toggled and its new state, as change and as commit", async () => {
    const onvaluechange = vi.fn<Change>();
    const onvaluecommit = vi.fn<Change>();
    const [root] = await checkboxGroups([{ value: ["Onion"], onvaluechange, onvaluecommit }]);
    await userEvent.click(boxOf(root, "Ham"));
    const detail = { option: { value: "Ham", label: "Ham" }, checked: true };
    expect(onvaluechange).toHaveBeenCalledExactlyOnceWith(["Ham", "Onion"], detail);
    expect(onvaluecommit).toHaveBeenCalledExactlyOnceWith(["Ham", "Onion"], detail);
    await userEvent.click(boxOf(root, "Onion"));
    expect(onvaluechange).toHaveBeenLastCalledWith(["Ham"], {
      option: { value: "Onion", label: "Onion" },
      checked: false,
    });
  });
});

describe("CheckboxGroup and the keyboard", () => {
  it("has every box as a tab stop, toggles with Space, and leaves the arrow keys alone", async () => {
    const [root] = await checkboxGroups([{}]);
    const boxes = boxesOf(root);
    expect(boxes.map((box) => box.tabIndex)).toEqual([0, 0, 0]);
    boxes[0]?.focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(boxes[1]);
    await userEvent.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(boxes[1]);
    await userEvent.keyboard(" ");
    expect(checkedOf(root)).toEqual([false, true, false]);
  });

  it("passes focus on from the group to its first checked option, or its first enabled one", async () => {
    const [chosen, none] = await checkboxGroups([
      { value: ["Onion"] },
      { options: [{ value: "a", label: "Off", disabled: true }, "Bee", "Sea"] },
    ]);
    chosen?.focus();
    expect(document.activeElement).toBe(boxOf(chosen, "Onion"));
    none?.focus();
    expect(document.activeElement).toBe(boxOf(none, "Bee"));
    await userEvent.click(part(chosen, "field.label"));
    expect(document.activeElement).toBe(boxOf(chosen, "Onion"));
    expect(checkedOf(chosen)).toEqual([false, false, true]);
  });
});

describe("CheckboxGroup and what a project hands it", () => {
  it("renders the consumer's content beside the box, with the option as it was given", async () => {
    const option = createRawSnippet<[ChoiceOptionArgs<OptionItem>]>((args) => ({
      render: () => `<b data-test="own">${args().option.label}: ${args().option.description}</b>`,
    }));
    const [root] = await checkboxGroups([{ options: mixed, option }]);
    const item = boxOf(root, "Ham: Smoked").closest('[data-ui="checkbox-group.item"]');
    expect(item?.querySelector('[data-test="own"]')?.textContent).toBe("Ham: Smoked");
    expect(item?.querySelector('[data-ui="checkbox-group.item-description"]')).toBeNull();
    expect(item?.querySelector('[data-ui="checkbox-group.item-icon"]')).toBeNull();
    expect(boxOf(root, "Ham: Smoked").hasAttribute("aria-describedby")).toBe(false);
  });

  it("warns in development when two options have one value, and uses the first", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const [root] = await checkboxGroups([{ options: ["Ham", { value: "Ham", label: "Again" }] }]);
    expect(boxesOf(root).map((input) => nameOf(input))).toEqual(["Ham"]);
    expect(warn.mock.calls[0]?.[0]).toContain("CheckboxGroup: more than one option has the value");
  });
});

describe("CheckboxGroup and the page that holds its value", () => {
  it("follows a value that is set from outside, without reporting a change", async () => {
    const onvaluechange = vi.fn<Change>();
    const screen = await render(Bound, { group: { onvaluechange } });
    const root = part(screen.container, "checkbox-group");
    exports(screen).set(["Onion", "Ham"]);
    await expect.poll(() => checkedOf(root)).toEqual([true, false, true]);
    exports(screen).set(undefined);
    await expect.poll(() => checkedOf(root)).toEqual([false, false, false]);
    expect(onvaluechange).not.toHaveBeenCalled();
  });

  it("shows what the page holds when the page does not take the write", async () => {
    const screen = await render(Bound, { refuse: true, initial: ["Ham"] });
    const root = part(screen.container, "checkbox-group");
    await userEvent.click(boxOf(root, "Olives"));
    await userEvent.click(boxOf(root, "Ham"));
    expect(checkedOf(root)).toEqual([true, false, false]);
    expect(shown(screen.container)).toBe('["Ham"]');
  });
});
