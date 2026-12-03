import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import Button from "../button/button.svelte";
import { cancel, fillEach, formOf } from "../field/hosts.fixture.js";
import { part, parts, pointerAway, stage, text } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { textInputs } from "../text-input/text-input.fixture.js";
import type { Size } from "../types.js";
import { inputOf, searchInputs } from "./search-input.fixture.js";
import SearchInput from "./search-input.svelte";

const sizes: (Size | undefined)[] = [undefined, "sm", "md", "lg"];
// Transitions end at once, so a position can be read as soon as the state has changed.
const still = { class: "grid w-80 gap-2 [--ui-duration-fast:0s]" };

/** How far under the top of its box the label of a field stands. */
function down(root: HTMLElement): number {
  return (
    part(root, "field.label").getBoundingClientRect().top -
    part(root, "search-input.control").getBoundingClientRect().top
  );
}

afterEach(pointerAway);

describe("SearchInput layout", () => {
  it("is as tall as a text input and a button at every size", async () => {
    const roots = await searchInputs(sizes.map((size) => ({ size })));
    const texts = await textInputs(sizes.map((size) => ({ size })));
    const buttons = await stage(
      Button,
      sizes.map((size) => ({ size, children: text("Search") })),
    );
    const heights = roots.map((root) => part(root, "search-input.control").offsetHeight);
    expect(heights).toEqual(texts.map((root) => part(root, "text-input.control").offsetHeight));
    expect(heights).toEqual(
      parts(buttons.container, "button").map((button) => button.offsetHeight),
    );
    expect(new Set(heights).size).toBe(3);
  });

  it("takes every label placement, and keeps a hidden label for assistive technology", async () => {
    const placements = ["top", "start", "end", "floating", "hidden"] as const;
    const roots = await searchInputs(
      placements.map((labelPlacement) => ({ labelPlacement })),
      still,
    );
    expect(roots.map((root) => root.dataset.labelPlacement)).toEqual([...placements]);
    const hidden = part(roots[4], "field.label");
    expect(hidden.textContent).toContain("Search");
    expect(hidden.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    expect(hidden.getAttribute("for")).toBe(inputOf(roots[4]).id);
  });
});

describe("SearchInput label and states", () => {
  it("rests a floating label after the icon while empty, and floats it over text", async () => {
    const floating = { labelPlacement: "floating" } as const;
    const [empty, filled] = await searchInputs([floating, { ...floating, value: "oak" }], still);
    const label = part(empty, "field.label").getBoundingClientRect();
    const icon = part(empty, "search-input.leading").getBoundingClientRect();
    expect(empty.dataset.floated).toBeUndefined();
    expect(label.left).toBeGreaterThanOrEqual(icon.right);
    expect(down(empty)).toBeGreaterThan(down(filled));
    expect(filled.dataset.floated).toBe("");
  });

  it("tells disabled and read-only fields apart on their inputs", async () => {
    const [off, locked] = await searchInputs([
      { value: "oak", disabled: true },
      { value: "oak", readonly: true },
    ]);
    expect(inputOf(off).disabled).toBe(true);
    expect(inputOf(locked).readOnly).toBe(true);
    expect(off.dataset.disabled).toBe("");
    expect(locked.dataset.readonly).toBe("");
  });
});

describe("SearchInput in a form", () => {
  it("submits its text under its name, and commits on Enter before the form is sent", async () => {
    const order: string[] = [];
    const onvaluecommit = (): void => {
      order.push("commit");
    };
    const { container, onsend } = await formOf(SearchInput, [
      { name: "q", onvaluecommit },
      { name: "kept", value: "oak", readonly: true },
      { name: "off", value: "x", disabled: true },
    ]);
    onsend.mockImplementation(() => {
      order.push("send");
    });
    await userEvent.type(inputOf(container), "pine{Enter}");
    expect(order).toEqual(["commit", "send"]);
    expect(onsend).toHaveBeenCalledWith([
      ["q", "pine"],
      ["kept", "oak"],
    ]);
  });

  it("returns to its reset target when the form is reset, unless the reset is cancelled", async () => {
    const fields = [
      { name: "a", value: "oak" },
      { name: "b", defaultValue: "ash" },
    ];
    const reset = await formOf(SearchInput, fields);
    const kept = await formOf(SearchInput, fields, { onreset: cancel });
    await fillEach(parts(reset.container, "search-input.input"), "x");
    await fillEach(parts(kept.container, "search-input.input"), "x");
    await reset.press("Reset");
    await kept.press("Reset");
    await expect.poll(() => reset.bound()).toBe('["oak","ash"]');
    expect(kept.bound()).toBe('["x","x"]');
  });
});
