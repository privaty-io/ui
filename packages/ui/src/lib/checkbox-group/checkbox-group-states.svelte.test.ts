import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { part, parts, pointerAway, px } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { boxOf as boxOfCheckbox, checkboxes } from "../checkbox/checkbox.fixture.js";
import {
  boxesOf,
  boxOf,
  checkboxGroups,
  checkedOf,
  type GroupProps,
} from "./checkbox-group.fixture.js";

type Change = NonNullable<GroupProps["onvaluechange"]>;

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

function tops(root: HTMLElement): number[] {
  return parts(root, "checkbox-group.item").map((item) => item.getBoundingClientRect().top);
}

function markOf(root: HTMLElement): DOMRect {
  return part(root, "checkbox-group.box").getBoundingClientRect();
}

describe("CheckboxGroup that takes no press", () => {
  it("disables every box natively when the group is disabled", async () => {
    const [root] = await checkboxGroups([{ disabled: true, value: ["Ham"] }]);
    expect(boxesOf(root).map((box) => box.disabled)).toEqual([true, true, true]);
    expect(root.dataset.disabled).toBe("");
    expect(checkedOf(root)).toEqual([true, false, false]);
  });

  it("keeps a disabled option reachable, says that it is disabled, and does not toggle it", async () => {
    const onvaluechange = vi.fn<Change>();
    const options = ["Ham", { value: "Olives", label: "Olives", disabled: true }, "Onion"];
    const [root] = await checkboxGroups([{ options, value: ["Olives"], onvaluechange }]);
    const olives = boxOf(root, "Olives");
    expect(olives.getAttribute("aria-disabled")).toBe("true");
    expect(olives.disabled).toBe(false);
    expect(olives.tabIndex).toBe(0);
    // Forced: the browser driver would otherwise wait for the box to stop being disabled.
    await userEvent.click(olives, { force: true });
    olives.focus();
    await userEvent.keyboard(" ");
    expect(checkedOf(root)).toEqual([false, true, false]);
    expect(onvaluechange).not.toHaveBeenCalled();
    await userEvent.click(boxOf(root, "Ham"));
    expect(onvaluechange).toHaveBeenLastCalledWith(["Ham", "Olives"], expect.anything());
  });

  it("can be focused and not changed when read-only, and says so on every box", async () => {
    const onvaluechange = vi.fn<Change>();
    const [root] = await checkboxGroups([{ readonly: true, value: ["Ham"], onvaluechange }]);
    const boxes = boxesOf(root);
    await userEvent.click(boxOf(root, "Olives"));
    await userEvent.click(part(parts(root, "checkbox-group.item")[0], "checkbox-group.item-label"));
    expect(document.activeElement).toBe(boxes[0]);
    expect(checkedOf(root)).toEqual([true, false, false]);
    expect(boxes.map((box) => box.getAttribute("aria-readonly"))).toEqual(["true", "true", "true"]);
    expect(root.dataset.readonly).toBe("");
    expect(onvaluechange).not.toHaveBeenCalled();
  });
});

describe("CheckboxGroup that is required or invalid", () => {
  it("says required in the group's name, which a plain group has no state for", async () => {
    const [root] = await checkboxGroups([{ required: true }]);
    const label = part(root, "field.label");
    expect(part(label, "field.required-text").textContent.trim()).toBe("required");
    expect(part(label, "field.marker").getAttribute("aria-hidden")).toBe("true");
    expect(root.hasAttribute("aria-required")).toBe(false);
    expect(boxesOf(root).some((box) => box.hasAttribute("aria-required"))).toBe(false);
  });

  it("says it in the project's word, and not at all for a group that is not required", async () => {
    const [required, plain] = await checkboxGroups([{ required: true }, {}], {
      config: { labels: { field: { requiredText: "skal udfyldes" } } },
    });
    expect(part(required, "field.required-text").textContent.trim()).toBe("skal udfyldes");
    expect(plain.querySelector('[data-ui="field.required-text"]')).toBeNull();
  });

  it("shows the error once, under the group, and gives it to every box", async () => {
    const options = [{ value: "a", label: "Ay", description: "First" }, "Bee"];
    const [root] = await checkboxGroups([{ id: "g", options, error: "Choose one" }]);
    const [first, second] = boxesOf(root);
    expect(parts(root, "field.error").map((error) => error.textContent.trim())).toEqual([
      "Choose one",
    ]);
    expect(root.dataset.invalid).toBe("");
    expect(first.getAttribute("aria-invalid")).toBe("true");
    expect(first.getAttribute("aria-describedby")).toBe("g-0-description g-error");
    expect(second.getAttribute("aria-describedby")).toBe("g-error");
    expect(root.getAttribute("aria-describedby")).toBe("g-error");
  });
});

describe("CheckboxGroup and its layout", () => {
  it("stands its options in a column, or in a row that wraps", async () => {
    const [column, row] = await checkboxGroups(
      [{}, { orientation: "horizontal", options: ["One", "Two", "Three", "Four", "Five", "Six"] }],
      { class: "w-56" },
    );
    expect(column.dataset.orientation).toBe("vertical");
    expect(new Set(tops(column)).size).toBe(3);
    expect(row.dataset.orientation).toBe("horizontal");
    expect(tops(row)[0]).toBe(tops(row)[1]);
    expect(new Set(tops(row)).size).toBeGreaterThan(1);
  });

  it("takes its orientation, placement and size from the config", async () => {
    const [root] = await checkboxGroups([{}], {
      config: {
        defaults: {
          CheckboxGroup: { orientation: "horizontal", labelPlacement: "start", size: "sm" },
        },
      },
    });
    expect(root.dataset.orientation).toBe("horizontal");
    expect(root.dataset.labelPlacement).toBe("start");
    expect(root.dataset.size).toBe("sm");
  });

  it("stands a label beside the group on the line of the first option", async () => {
    const [root] = await checkboxGroups([{ labelPlacement: "start" }]);
    const label = part(root, "field.label").getBoundingClientRect();
    const first = part(root, "checkbox-group.item-label").getBoundingClientRect();
    expect(label.right).toBeLessThanOrEqual(first.left);
    expect(Math.abs(label.top + label.height / 2 - (first.top + first.height / 2))).toBeLessThan(1);
  });

  it("renders floating as top: it has no box to float in", async () => {
    const [root] = await checkboxGroups([{ labelPlacement: "floating" }]);
    expect(root.dataset.labelPlacement).toBe("top");
  });
});

describe("CheckboxGroup and the looks of an option", () => {
  it.for(["sm", "md", "lg"] as const)("draws the box a Checkbox of size %s draws", async (size) => {
    const [single] = await checkboxes([{ size }]);
    const [group] = await checkboxGroups([{ size }]);
    const [alone, grouped] = [boxOfCheckbox(single), part(group, "checkbox-group.box")].map(
      (box) => [
        box.getBoundingClientRect().width,
        box.getBoundingClientRect().height,
        getComputedStyle(box).borderRadius,
      ],
    );
    expect(grouped).toEqual(alone);
  });

  it("stands the box on the first line of its option", async () => {
    const [large] = await checkboxGroups([{ size: "lg" }], { class: "w-40" });
    const text = part(large, "checkbox-group.item-label");
    const line = px(getComputedStyle(text).lineHeight);
    const middle = markOf(large).top + markOf(large).height / 2;
    expect(Math.abs(middle - (text.getBoundingClientRect().top + line / 2))).toBeLessThan(1);
  });

  it("makes a whole option the hit area, taller for a coarse pointer, and dims it in forced colors", async () => {
    const options = ["Ham", { value: "o", label: "Olives", disabled: true }];
    const [root] = await checkboxGroups([{ options }]);
    const [item, off] = parts(root, "checkbox-group.item");
    expect(item.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    expect(item.className).toContain("pointer-coarse:min-h-ui-hit");
    expect(item.className).toContain(
      "forced-colors:has-[input[aria-disabled=true]]:text-[GrayText]",
    );
    expect(getComputedStyle(off).color).not.toBe(getComputedStyle(item).color);
  });
});
