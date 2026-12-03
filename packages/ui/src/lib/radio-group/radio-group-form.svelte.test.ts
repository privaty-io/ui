import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cancel, formOf as hostOf } from "../field/hosts.fixture.js";
import { parts, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import {
  checkedOf,
  Group,
  type GroupProps,
  radioGroups,
  radioOf,
  sizes,
} from "./radio-group.fixture.js";

type Change = NonNullable<GroupProps["onvaluechange"]>;

async function formOf(fields: Partial<GroupProps>[], more?: { onreset?: (event: Event) => void }) {
  const hosted = await hostOf(
    Group,
    fields.map((field) => ({ options: sizes, ...field })),
    more,
  );
  const groups = parts(hosted.container, "radio-group");
  return { ...hosted, groups, checked: () => groups.map((group) => checkedOf(group)) };
}

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("RadioGroup in a form", () => {
  it("submits its value under its name, and an empty string while nothing is chosen", async () => {
    const { groups, onsend, press } = await formOf([
      { name: "size", value: "Small" },
      { name: "none" },
      { name: "gone", value: "Huge" },
      { name: "off", value: "Small", disabled: true },
      { name: "locked", value: "Large", readonly: true },
      { value: "Small" },
    ]);
    await userEvent.click(radioOf(groups[0], "Large"));
    await press("Submit");
    expect(radioOf(groups[0], "Large").form).toBeNull();
    expect(onsend).toHaveBeenCalledWith([
      ["size", "Large"],
      ["none", ""],
      ["gone", "Huge"],
      ["locked", "Large"],
    ]);
  });

  it("submits a number as its text", async () => {
    const { onsend, press } = await hostOf(Group as never, [
      { name: "id", options: [1, 2, 3], value: 2 } as never,
    ]);
    await press("Submit");
    expect(onsend).toHaveBeenCalledWith([["id", "2"]]);
  });

  it("belongs to the form it names, wherever it stands", async () => {
    const [root] = await radioGroups([{ name: "size", form: "order", value: "Small" }]);
    const form = document.createElement("form");
    form.id = "order";
    root.after(form);
    expect([...new FormData(form)]).toEqual([["size", "Small"]]);
    await userEvent.click(radioOf(root, "Large"));
    form.reset();
    await expect.poll(() => checkedOf(root)).toEqual([true, false, false]);
    form.remove();
  });
});

describe("RadioGroup and a form reset", () => {
  it("returns to the value it mounted with, or to defaultValue, without reporting a change", async () => {
    const onvaluechange = vi.fn<Change>();
    const { groups, checked, bound, press } = await formOf([
      { name: "a", value: "Small", onvaluechange },
      { name: "b", value: "Small", defaultValue: "Large", onvaluechange },
      { name: "c", onvaluechange },
      { name: "d", value: "Small", defaultValue: null, onvaluechange },
    ]);
    await userEvent.click(radioOf(groups[0], "Medium"));
    await userEvent.click(radioOf(groups[2], "Medium"));
    onvaluechange.mockClear();
    await press("Reset");
    await expect.poll(checked).toEqual([
      [true, false, false],
      [false, false, true],
      [false, false, false],
      [false, false, false],
    ]);
    expect(bound()).toBe('["Small","Large",null,null]');
    expect(onvaluechange).not.toHaveBeenCalled();
  });

  it("submits the value it went back to", async () => {
    const { groups, onsend, press } = await formOf([{ name: "a", value: "Small" }]);
    await userEvent.click(radioOf(groups[0], "Large"));
    await press("Reset");
    await expect.poll(() => checkedOf(groups[0])).toEqual([true, false, false]);
    await press("Submit");
    expect(onsend).toHaveBeenCalledWith([["a", "Small"]]);
  });

  it("stays as it is when the reset is cancelled", async () => {
    const { groups, checked, bound, press } = await formOf([{ name: "a", value: "Small" }], {
      onreset: cancel,
    });
    await userEvent.click(radioOf(groups[0], "Large"));
    await press("Reset");
    expect(checked()).toEqual([[false, false, true]]);
    expect(bound()).toBe('["Large"]');
  });
});
