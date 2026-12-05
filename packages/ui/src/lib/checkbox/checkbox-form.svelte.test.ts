import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cancel, checkedFormOf } from "../field/hosts.fixture.js";
import { parts, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Checkbox from "./checkbox.svelte";
import type { CheckboxChangeDetail, CheckboxProps } from "./types.js";

type Change = (checked: boolean, detail: CheckboxChangeDetail) => void;

async function formOf(
  fields: Partial<CheckboxProps>[],
  more?: { onreset?: (event: Event) => void },
) {
  const hosted = await checkedFormOf(Checkbox, fields, more);
  const inputs = parts(hosted.container, "checkbox.input") as HTMLInputElement[];
  return { ...hosted, inputs, checked: () => inputs.map((input) => input.checked) };
}

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("Checkbox in a form", () => {
  it("submits its name and value when checked, and nothing when not", async () => {
    const { onsend, press } = await formOf([
      { name: "plain", checked: true },
      { name: "valued", value: "yes", checked: true },
      { name: "off" },
      { name: "locked", checked: true, readonly: true },
      { name: "disabled", checked: true, disabled: true },
      { name: "mixed", indeterminate: true },
      { checked: true },
    ]);
    await press("Submit");
    expect(onsend).toHaveBeenCalledWith([
      ["plain", "on"],
      ["valued", "yes"],
      ["locked", "on"],
    ]);
  });

  it("never blocks a native submit", async () => {
    const { form, onsend, press } = await formOf([{ name: "terms", required: true }]);
    expect(form.checkValidity()).toBe(true);
    await press("Submit");
    expect(onsend).toHaveBeenCalledWith([]);
  });
});

describe("Checkbox and a form reset", () => {
  it("returns to the state it mounted with, or to defaultChecked, without reporting a change", async () => {
    const oncheckedchange = vi.fn<Change>();
    const { inputs, checked, bound, press } = await formOf([
      { name: "a", oncheckedchange },
      { name: "b", checked: true, oncheckedchange },
      { name: "c", defaultChecked: true, oncheckedchange },
      { name: "d", checked: true, defaultChecked: false, oncheckedchange },
    ]);
    await userEvent.click(inputs[0]);
    await userEvent.click(inputs[1]);
    expect(checked()).toEqual([true, false, false, true]);
    oncheckedchange.mockClear();
    await press("Reset");
    await expect.poll(checked).toEqual([false, true, true, false]);
    // The browser resets the inputs itself; the bound props follow a moment later.
    await expect.poll(bound).toBe("[false,true,true,false]");
    expect(oncheckedchange).not.toHaveBeenCalled();
  });

  it("goes back at once when a script resets the form", async () => {
    const { form, inputs, checked, bound } = await formOf([{ name: "a", checked: true }]);
    await userEvent.click(inputs[0]);
    form.reset();
    await expect.poll(checked).toEqual([true]);
    await expect.poll(bound).toBe("[true]");
  });

  it("stays as it is when the reset is cancelled", async () => {
    const { inputs, checked, bound, press } = await formOf([{ name: "a", checked: true }], {
      onreset: cancel,
    });
    await userEvent.click(inputs[0]);
    await press("Reset");
    await userEvent.click(inputs[0]);
    await userEvent.click(inputs[0]);
    expect(checked()).toEqual([false]);
    expect(bound()).toBe("[false]");
  });
});
