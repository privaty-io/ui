import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { formOf as hostOf } from "../field/hosts.fixture.js";
import { parts, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { type Changed, press } from "./tags-input.fixture.js";
import TagsInput from "./tags-input.svelte";
import type { TagsInputProps } from "./types.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

async function formOf(fields: Partial<TagsInputProps>[]) {
  const hosted = await hostOf(
    TagsInput,
    fields.map((field, index) => ({ label: `Field ${index}`, ...field })),
  );
  const inputs = parts(hosted.container, "tags-input.input") as HTMLInputElement[];
  return { ...hosted, inputs, drafts: () => inputs.map((input) => input.value) };
}

describe("TagsInput in a form", () => {
  it("submits one value for each tag under its name, and nothing of a draft", async () => {
    const {
      onsend,
      form,
      inputs,
      press: pressButton,
    } = await formOf([
      { name: "k", value: ["a", "b"] },
      { name: "none" },
      { name: "off", value: ["x"], disabled: true },
      { name: "locked", value: ["y"], readonly: true },
      { value: ["unnamed"] },
    ]);
    expect(inputs.map((input) => input.name)).toEqual(["", "", "", "", ""]);
    await userEvent.fill(inputs.at(0) ?? document.body, "draft");
    form.requestSubmit();
    expect(onsend).toHaveBeenLastCalledWith([
      ["k", "a"],
      ["k", "b"],
      ["locked", "y"],
    ]);
    // By the time a button is pressed the field was left, and the draft is a tag.
    await pressButton("Submit");
    expect(onsend).toHaveBeenLastCalledWith([
      ["k", "a"],
      ["k", "b"],
      ["k", "draft"],
      ["locked", "y"],
    ]);
  });

  it("keeps Enter while there is a draft, and leaves it to the form in an empty field", async () => {
    const { onsend, inputs, bound } = await formOf([{ name: "k", value: ["a"] }]);
    inputs.at(0)?.focus();
    await press("x{Enter}");
    expect(onsend).not.toHaveBeenCalled();
    expect(bound()).toBe('[["a","x"]]');
    await press("{Enter}");
    expect(onsend).toHaveBeenCalledExactlyOnceWith([
      ["k", "a"],
      ["k", "x"],
    ]);
  });
});

describe("TagsInput in a form that is reset", () => {
  it("returns to the tags it mounted with, or to defaultValue, and empties the draft", async () => {
    const onvaluechange = vi.fn<Changed>();
    const { inputs, bound, drafts, form } = await formOf([
      { name: "a", value: ["x"], onvaluechange },
      { name: "b", value: ["x"], defaultValue: ["d", "e"], onvaluechange },
      { name: "c", onvaluechange },
    ]);
    const [first, second, third] = inputs;
    first?.focus();
    await press("new{Enter}");
    second?.focus();
    await press("{Backspace}");
    await userEvent.fill(third ?? document.body, "x");
    await userEvent.fill(second ?? document.body, "draft");
    expect(bound()).toBe('[["x","new"],[],["x"]]');
    onvaluechange.mockClear();
    // From script: a press on a button leaves the field first, and the draft is a tag by then.
    form.reset();
    await expect.poll(bound).toBe('[["x"],["d","e"],[]]');
    expect(drafts()).toEqual(["", "", ""]);
    expect(onvaluechange).not.toHaveBeenCalled();
  });

  it("is reset to its tags by a button too, which the draft does not survive", async () => {
    const {
      inputs,
      bound,
      drafts,
      press: pressButton,
    } = await formOf([{ name: "a", value: ["x"] }]);
    inputs.at(0)?.focus();
    await press("y{Enter}draft");
    await pressButton("Reset");
    await expect.poll(bound).toBe('[["x"]]');
    expect(drafts()).toEqual([""]);
  });
});
