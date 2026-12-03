import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cancel, formOf as hostOf } from "../field/hosts.fixture.js";
import { parts, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import {
  boxOf,
  checkboxGroups,
  checkedOf,
  Group,
  type GroupProps,
  toppings,
} from "./checkbox-group.fixture.js";

type Change = NonNullable<GroupProps["onvaluechange"]>;

async function formOf(fields: Partial<GroupProps>[], more?: { onreset?: (event: Event) => void }) {
  const hosted = await hostOf(
    Group,
    fields.map((field) => ({ options: toppings, ...field })),
    more,
  );
  const groups = parts(hosted.container, "checkbox-group");
  return { ...hosted, groups, checked: () => groups.map((group) => checkedOf(group)) };
}

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("CheckboxGroup in a form", () => {
  it("submits one entry for each chosen value under its name", async () => {
    const options = ["Ham", { value: "Olives", label: "Olives", disabled: true }, "Onion"];
    const { groups, onsend, press } = await formOf([
      { name: "pizza", options, value: ["Olives", "Gone"] },
      { name: "none" },
      { name: "off", value: ["Ham"], disabled: true },
      { name: "locked", value: ["Onion"], readonly: true },
      { value: ["Ham"] },
    ]);
    await userEvent.click(boxOf(groups[0], "Onion"));
    await press("Submit");
    expect(onsend).toHaveBeenCalledWith([
      ["pizza", "Olives"],
      ["pizza", "Onion"],
      ["pizza", "Gone"],
      ["locked", "Onion"],
    ]);
  });

  it("submits numbers as their text, in the order the value has them", async () => {
    const { onsend, press } = await hostOf(Group as never, [
      { name: "ids", options: [1, 2, 3], value: [3, 1] } as never,
    ]);
    await press("Submit");
    expect(onsend).toHaveBeenCalledWith([
      ["ids", "3"],
      ["ids", "1"],
    ]);
  });

  it("belongs to the form it names, wherever it stands", async () => {
    const [root] = await checkboxGroups([{ name: "pizza", form: "order", value: ["Ham"] }]);
    const form = document.createElement("form");
    form.id = "order";
    root.after(form);
    expect([...new FormData(form)]).toEqual([["pizza", "Ham"]]);
    await userEvent.click(boxOf(root, "Onion"));
    form.reset();
    await expect.poll(() => checkedOf(root)).toEqual([true, false, false]);
    form.remove();
  });
});

describe("CheckboxGroup and a form reset", () => {
  it("returns to the value it mounted with, or to defaultValue, without reporting a change", async () => {
    const onvaluechange = vi.fn<Change>();
    const { groups, checked, bound, press } = await formOf([
      { name: "a", value: ["Ham"], onvaluechange },
      { name: "b", value: ["Ham"], defaultValue: ["Onion", "Olives"], onvaluechange },
      { name: "c", onvaluechange },
    ]);
    await userEvent.click(boxOf(groups[0], "Onion"));
    await userEvent.click(boxOf(groups[2], "Olives"));
    onvaluechange.mockClear();
    await press("Reset");
    await expect.poll(checked).toEqual([
      [true, false, false],
      [false, true, true],
      [false, false, false],
    ]);
    expect(bound()).toBe('[["Ham"],["Onion","Olives"],[]]');
    expect(onvaluechange).not.toHaveBeenCalled();
  });

  it("submits the value it went back to", async () => {
    const { groups, onsend, press } = await formOf([{ name: "a", value: ["Ham"] }]);
    await userEvent.click(boxOf(groups[0], "Onion"));
    await press("Reset");
    await expect.poll(() => checkedOf(groups[0])).toEqual([true, false, false]);
    await press("Submit");
    expect(onsend).toHaveBeenCalledWith([["a", "Ham"]]);
  });

  it("stays as it is when the reset is cancelled", async () => {
    const { groups, checked, bound, press } = await formOf([{ name: "a", value: ["Ham"] }], {
      onreset: cancel,
    });
    await userEvent.click(boxOf(groups[0], "Onion"));
    await press("Reset");
    await userEvent.click(boxOf(groups[0], "Olives"));
    expect(checked()).toEqual([[true, true, true]]);
    expect(bound()).toBe('[["Ham","Olives","Onion"]]');
  });
});
