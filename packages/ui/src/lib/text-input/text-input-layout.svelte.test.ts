import User from "@lucide/svelte/icons/user";
import { afterEach, describe, expect, it } from "vitest";
import Button from "../button/button.svelte";
import { part, parts, pointerAway, stage, text } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import type { Density, Size } from "../types.js";
import { inputOf, textInputs } from "./text-input.fixture.js";

const sizes: (Size | undefined)[] = [undefined, "sm", "md", "lg"];
// Transitions end at once, so a position can be read as soon as the state has changed.
const still = { class: "grid w-80 gap-2 [--ui-duration-fast:0s]" };

function box(root: HTMLElement): DOMRect {
  return part(root, "text-input.control").getBoundingClientRect();
}

function style(root: HTMLElement): CSSStyleDeclaration {
  return getComputedStyle(part(root, "text-input.control"));
}

function label(root: HTMLElement): HTMLElement {
  return part(root, "field.label");
}

function middle(rect: DOMRect): number {
  return rect.top + rect.height / 2;
}

afterEach(pointerAway);

describe("TextInput box", () => {
  it.for<Density>(["comfortable", "compact"])(
    "is as tall as a button of the same size (%s)",
    async (density) => {
      const roots = await textInputs(
        sizes.map((size) => ({ size })),
        { density },
      );
      const buttons = await stage(
        Button,
        sizes.map((size) => ({ size, children: text("Save") })),
        { density },
      );
      const heights = parts(buttons.container, "button").map(
        (button) => button.getBoundingClientRect().height,
      );
      expect(roots.map((root) => box(root).height)).toEqual(heights);
      expect(new Set(heights).size).toBeGreaterThan(2);
    },
  );

  it("draws the border and ring on the box, and nothing on the input", async () => {
    const [root] = await textInputs([{}], still);
    const control = part(root, "text-input.control");
    const input = inputOf(root);
    expect(getComputedStyle(control).borderTopWidth).toBe("1px");
    expect(getComputedStyle(control).outlineStyle).toBe("none");
    expect(getComputedStyle(input).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(getComputedStyle(input).fontSize).toBe(getComputedStyle(control).fontSize);
    input.focus();
    await expect.poll(() => getComputedStyle(control).outlineWidth).toBe("2px");
    expect(getComputedStyle(control).outlineStyle).toBe("solid");
    expect(getComputedStyle(input).outlineStyle).toBe("none");
  });
});

describe("TextInput box states and content", () => {
  it("tells invalid, read-only and disabled apart from the plain box", async () => {
    const [plain, wrong, locked, off] = await textInputs(
      [{}, { error: "Wrong" }, { readonly: true }, { disabled: true }],
      still,
    );
    expect(style(wrong).borderTopColor).not.toBe(style(plain).borderTopColor);
    expect(style(plain).borderTopStyle).toBe("solid");
    expect(style(locked).borderTopStyle).toBe("dashed");
    expect(style(locked).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(style(off).opacity).toBe("0.5");
    expect(style(plain).opacity).toBe("1");
  });

  it("keeps long text inside, and the counter under the box at the end of the line", async () => {
    const value = "a-rather-long-subdomain-that-does-not-fit-the-box-at-all";
    const [root] = await textInputs(
      [{ value, trailing: text(".example.com"), counter: true, error: "Too long" }],
      still,
    );
    const control = box(root);
    const counter = part(root, "text-input.counter").getBoundingClientRect();
    const error = part(root, "field.error").getBoundingClientRect();
    expect(control.width).toBe(root.getBoundingClientRect().width);
    expect(part(root, "text-input.trailing").getBoundingClientRect().right).toBeLessThan(
      control.right,
    );
    expect(inputOf(root).scrollWidth).toBeGreaterThan(inputOf(root).clientWidth);
    expect(counter.top).toBeGreaterThanOrEqual(control.bottom);
    expect(Math.abs(counter.right - control.right)).toBeLessThan(1);
    expect(error.left).toBe(control.left);
    expect(Math.abs(error.top - counter.top)).toBeLessThan(4);
  });

  it("carries the classes for a coarse pointer, which a test page cannot be given", async () => {
    const [root] = await textInputs([{ clearable: true, value: "Ada" }]);
    expect([...inputOf(root).classList]).toContain(
      "pointer-coarse:text-[max(1rem,var(--ui-control-font-size))]",
    );
    expect([...part(root, "text-input.clear").classList]).toContain(
      "pointer-coarse:after:min-h-ui-hit",
    );
  });
});

describe("TextInput label placement", () => {
  it("puts the label above, before, after, or out of sight", async () => {
    const [top, start, end, hidden] = await textInputs(
      [
        { labelPlacement: "top" },
        { labelPlacement: "start", error: "Wrong" },
        { labelPlacement: "end" },
        { labelPlacement: "hidden" },
      ],
      { class: "grid w-80 gap-2 [--ui-field-label-width:100px]" },
    );
    const rect = (root: HTMLElement): DOMRect => label(root).getBoundingClientRect();
    expect(rect(top).bottom).toBeLessThanOrEqual(box(top).top);
    expect(rect(top).left).toBe(box(top).left);
    expect(rect(start).right).toBeLessThanOrEqual(box(start).left);
    expect(rect(start).width).toBe(100);
    expect(Math.abs(middle(rect(start)) - middle(box(start)))).toBeLessThan(1);
    expect(part(start, "field.error").getBoundingClientRect().left).toBe(box(start).left);
    expect(rect(end).left).toBeGreaterThanOrEqual(box(end).right);
    expect(Math.abs(middle(rect(end)) - middle(box(end)))).toBeLessThan(1);
    expect(rect(hidden).width).toBe(1);
    expect(box(hidden).top).toBe(hidden.getBoundingClientRect().top);
    expect(inputOf(hidden).labels?.[0]).toBe(label(hidden));
  });
});

describe("TextInput floating label", () => {
  it("rests in the text's place while empty, and is small at the top of the box otherwise", async () => {
    const [empty, filled] = await textInputs(
      [{ labelPlacement: "floating" }, { labelPlacement: "floating", value: "Ada" }],
      still,
    );
    const resting = label(empty).getBoundingClientRect();
    const floated = label(filled).getBoundingClientRect();
    expect(empty.dataset.floated).toBeUndefined();
    expect(filled.dataset.floated).toBe("");
    expect(box(empty).height).toBe(48);
    expect(box(filled).height).toBe(48);
    expect(getComputedStyle(label(empty)).fontSize).toBe(getComputedStyle(inputOf(empty)).fontSize);
    expect(Math.abs(middle(resting) - middle(box(empty)))).toBeLessThan(1);
    expect(getComputedStyle(label(filled)).fontSize).toBe("12px");
    expect(floated.top - box(filled).top).toBeLessThan(8);
    expect(floated.left).toBe(resting.left);
    expect(middle(inputOf(filled).getBoundingClientRect())).toBeGreaterThan(floated.bottom);
  });

  it("floats while the input has focus, and shows the placeholder only then", async () => {
    const [root] = await textInputs([{ labelPlacement: "floating", placeholder: "Type" }], still);
    const input = inputOf(root);
    const placeholder = (): string => getComputedStyle(input, "::placeholder").color;
    expect(placeholder()).toBe("rgba(0, 0, 0, 0)");
    input.focus();
    await expect.poll(() => getComputedStyle(label(root)).fontSize).toBe("12px");
    expect(placeholder()).not.toBe("rgba(0, 0, 0, 0)");
    await expect.poll(() => root.dataset.floated).toBe("");
    input.blur();
    await expect.poll(() => getComputedStyle(label(root)).fontSize).toBe("16px");
    expect(root.dataset.floated).toBeUndefined();
  });

  it("floats over text the script has not been told of, as before a page has hydrated", async () => {
    const [root] = await textInputs([{ labelPlacement: "floating" }], still);
    expect(inputOf(root).getAttribute("placeholder")).toBe(" ");
    inputOf(root).value = "Typed early";
    await expect.poll(() => getComputedStyle(label(root)).fontSize).toBe("12px");
    expect(root.dataset.floated).toBeUndefined();
    const [plain] = await textInputs([{}]);
    expect(inputOf(plain).hasAttribute("placeholder")).toBe(false);
    expect(inputOf(plain).dataset.fieldProbe).toBeUndefined();
  });
});

describe("TextInput floating label beside content, and at every size", () => {
  it("rests after the icon, and stays floated beside leading or trailing content", async () => {
    const [icon, leading, trailing] = await textInputs(
      [
        { labelPlacement: "floating", icon: User },
        { labelPlacement: "floating", leading: text("https://") },
        { labelPlacement: "floating", trailing: text("DKK") },
      ],
      still,
    );
    const symbol = part(icon, "text-input.leading").getBoundingClientRect();
    expect(label(icon).getBoundingClientRect().left).toBeGreaterThan(symbol.right);
    expect(label(icon).getBoundingClientRect().left).toBe(
      inputOf(icon).getBoundingClientRect().left,
    );
    expect(Math.abs(middle(symbol) - middle(box(icon)))).toBeLessThan(1);
    expect(leading.dataset.floated).toBe("");
    expect(trailing.dataset.floated).toBe("");
    expect(getComputedStyle(label(leading)).fontSize).toBe("12px");
  });

  it("is a real label at every size, and the box is taller by the same amount", async () => {
    const roots = await textInputs(
      sizes.map((size) => ({ size, labelPlacement: "floating" as const })),
      still,
    );
    expect(roots.map((root) => box(root).height)).toEqual([48, 40, 48, 56]);
    for (const root of roots) expect(inputOf(root).labels?.[0]).toBe(label(root));
  });
});
