import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { formOf as hostOf } from "../field/hosts.fixture.js";
import { parts, pointerAway, still } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { type Changed, countries, Field, type FieldProps, press } from "./combobox.fixture.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

async function formOf(fields: Partial<FieldProps>[]) {
  const hosted = await hostOf(
    Field,
    fields.map((field) => ({ options: countries, ...field })),
  );
  still(hosted.container);
  const inputs = parts(hosted.container, "combobox.input") as HTMLInputElement[];
  return { ...hosted, inputs, texts: () => inputs.map((input) => input.value) };
}

describe("Combobox in a form", () => {
  it("submits its value, and never its text", async () => {
    const {
      onsend,
      press: pressButton,
      inputs,
    } = await formOf([
      { name: "a", value: "dk" },
      { name: "none" },
      { name: "off", value: "be", disabled: true },
      { name: "locked", value: "br", readonly: true },
      { value: "at" },
    ]);
    expect(inputs.map((input) => input.name)).toEqual(["", "", "", "", ""]);
    await pressButton("Submit");
    expect(onsend).toHaveBeenCalledWith([
      ["a", "dk"],
      ["none", ""],
      ["locked", "br"],
    ]);
  });

  it("settles the text for Enter in the field before the form takes its values", async () => {
    const { onsend, inputs, bound } = await formOf([{ name: "a", value: "dk" }]);
    const [input] = inputs;
    await userEvent.fill(input ?? document.body, "brazil");
    // With the list open Enter chooses, and the form gets nothing of it.
    await press("{Enter}");
    expect(onsend).not.toHaveBeenCalled();
    expect(bound()).toBe('["br"]');
    await userEvent.fill(input ?? document.body, "austria");
    await press("{Escape}{Enter}");
    expect(onsend).toHaveBeenCalledExactlyOnceWith([["a", "at"]]);
  });
});

describe("Combobox and a form that is reset", () => {
  it("returns to the value it mounted with, or to defaultValue, and shows it", async () => {
    const onvaluechange = vi.fn<Changed>();
    const {
      inputs,
      press: pressButton,
      texts,
      bound,
    } = await formOf([
      { name: "a", value: "dk", onvaluechange },
      { name: "b", value: "dk", defaultValue: "be", onvaluechange },
      { name: "c", onvaluechange },
    ]);
    const [first, second, third] = inputs;
    await userEvent.fill(first ?? document.body, "brazil");
    await userEvent.fill(second ?? document.body, "austria");
    await userEvent.fill(third ?? document.body, "zz");
    await press("{Tab}");
    expect(bound()).toBe('["br","at",null]');
    onvaluechange.mockClear();
    await pressButton("Reset");
    await expect.poll(texts).toEqual(["Denmark", "Belgium", ""]);
    await expect.poll(bound).toBe('["dk","be",null]');
    expect(onvaluechange).not.toHaveBeenCalled();
  });
});
