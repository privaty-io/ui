import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { formOf } from "../field/hosts.fixture.js";
import { part, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { textInputs } from "../text-input/text-input.fixture.js";
import type { Size } from "../types.js";
import { inputOf, known, passwordInputs, revealOf } from "./password-input.fixture.js";
import PasswordInput from "./password-input.svelte";

const sizes: (Size | undefined)[] = [undefined, "sm", "md", "lg"];
// Transitions end at once, so a position can be read as soon as the state has changed.
const still = { class: "grid w-80 gap-2 [--ui-duration-fast:0s]" };

function labelSize(root: HTMLElement): string {
  return getComputedStyle(part(root, "field.label")).fontSize;
}

afterEach(pointerAway);

describe("PasswordInput layout", () => {
  it("is as tall as a text input at every size", async () => {
    const roots = await passwordInputs(sizes.map((size) => ({ size })));
    const texts = await textInputs(sizes.map((size) => ({ size })));
    const heights = roots.map((root) => part(root, "password-input.control").offsetHeight);
    expect(heights).toEqual(texts.map((root) => part(root, "text-input.control").offsetHeight));
    expect(new Set(heights).size).toBe(3);
  });

  it("takes every label placement, and rests a floating label only while it is empty", async () => {
    const placements = ["top", "start", "end", "floating", "hidden"] as const;
    const roots = await passwordInputs(
      [
        ...placements.map((labelPlacement) => ({ labelPlacement })),
        { labelPlacement: "floating", value: "secret" },
      ],
      still,
    );
    expect(roots.slice(0, 5).map((root) => root.dataset.labelPlacement)).toEqual([...placements]);
    const [empty, filled] = [roots[3], roots[5]];
    expect(empty.dataset.floated).toBeUndefined();
    expect(inputOf(empty).dataset.fieldProbe).toBe("");
    expect(filled.dataset.floated).toBe("");
    expect(labelSize(empty)).toBe(getComputedStyle(inputOf(empty)).fontSize);
    expect(labelSize(filled)).toBe("12px");
    for (const root of roots) expect(inputOf(root).labels?.[0]).toBe(part(root, "field.label"));
  });
});

describe("PasswordInput in a form", () => {
  it("is masked again when its form is submitted, before anything reads the field", async () => {
    const shown = { name: "password", value: "secret", revealed: true, ...known };
    const { container, onsend, press } = await formOf(PasswordInput, [shown]);
    const other = await formOf(PasswordInput, [shown]);
    const input = inputOf(container);
    expect(input.type).toBe("text");
    const types: string[] = [];
    onsend.mockImplementation(() => {
      types.push(input.type);
    });
    await press("Submit");
    expect(types).toEqual(["password"]);
    expect(onsend).toHaveBeenCalledWith([["password", "secret"]]);
    await expect.poll(() => revealOf(container).getAttribute("aria-pressed")).toBe("false");
    expect(input.type).toBe("password");
    // The submit of one form is nothing to a field of another.
    expect(inputOf(other.container).type).toBe("text");
  });

  it("is masked again on reset, and returns to its reset target", async () => {
    const { container, bound, press } = await formOf(PasswordInput, [
      { name: "password", value: "secret", revealed: true, ...known },
    ]);
    const input = inputOf(container);
    await userEvent.type(input, "x");
    expect(bound()).toBe('["secretx"]');
    await press("Reset");
    await expect.poll(() => [input.value, input.type]).toEqual(["secret", "password"]);
    await expect.poll(bound).toBe('["secret"]');
    expect(revealOf(container).getAttribute("aria-pressed")).toBe("false");
  });

  it("submits its text, not when disabled, and never blocks a native submit", async () => {
    const { form, onsend, press } = await formOf(PasswordInput, [
      { name: "must", required: true, ...known },
      { name: "long", value: "abcdef", maxlength: 3, ...known },
      { name: "off", value: "x", disabled: true, ...known },
      { name: "locked", value: "y", readonly: true, ...known },
    ]);
    expect(form.checkValidity()).toBe(true);
    await press("Submit");
    expect(onsend).toHaveBeenCalledWith([
      ["must", ""],
      ["long", "abcdef"],
      ["locked", "y"],
    ]);
  });
});
