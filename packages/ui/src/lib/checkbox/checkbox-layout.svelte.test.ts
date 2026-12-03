import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { markup, part, pointerAway, px } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { boxOf, checkboxes, inputOf } from "./checkbox.fixture.js";

afterEach(pointerAway);

function rects(root: HTMLElement): { label: DOMRect; box: DOMRect } {
  return {
    label: part(root, "field.label").getBoundingClientRect(),
    box: boxOf(root).getBoundingClientRect(),
  };
}

function fill(root: HTMLElement): string {
  return getComputedStyle(boxOf(root)).backgroundColor;
}

function mark(root: HTMLElement): string {
  return getComputedStyle(part(root, "checkbox.indicator")).opacity;
}

describe("Checkbox and its label", () => {
  it("has the label at the end by default, whatever the config says of fields", async () => {
    const [root] = await checkboxes([{}], { config: { field: { labelPlacement: "top" } } });
    const { label, box } = rects(root);
    expect(root.dataset.labelPlacement).toBe("end");
    expect(label.left).toBeGreaterThan(box.right);
    expect(Math.abs(label.top + label.height / 2 - (box.top + box.height / 2))).toBeLessThan(1);
  });

  it("takes its own default from the config", async () => {
    const [root] = await checkboxes([{}], {
      config: { defaults: { Checkbox: { labelPlacement: "start" } } },
    });
    expect(root.dataset.labelPlacement).toBe("start");
  });

  it("puts the label before the box at the start, with the box at the end of the row", async () => {
    const [root] = await checkboxes([{ labelPlacement: "start" }], { class: "w-80" });
    const { label, box } = rects(root);
    expect(label.right).toBeLessThanOrEqual(box.left);
    expect(Math.abs(box.right - root.getBoundingClientRect().right)).toBeLessThan(1);
  });

  it("puts the label above the box on top, and hides it without losing the name", async () => {
    const [top, hidden] = await checkboxes([
      { labelPlacement: "top" },
      { labelPlacement: "hidden" },
    ]);
    const { label, box } = rects(top);
    expect(label.bottom).toBeLessThanOrEqual(box.top);
    expect(getComputedStyle(part(hidden, "field.label")).position).toBe("absolute");
    expect(inputOf(hidden).labels?.[0]?.textContent.trim()).toBe("Agree");
  });

  it("renders floating as end: it has no box to float in", async () => {
    const [root] = await checkboxes([{ labelPlacement: "floating" }]);
    expect(root.dataset.labelPlacement).toBe("end");
  });
});

describe("Checkbox and its size", () => {
  it("draws a larger box and larger text for a larger size", async () => {
    const roots = await checkboxes([{ size: "sm" }, { size: "md" }, { size: "lg" }]);
    const boxes = roots.map((root) => boxOf(root).getBoundingClientRect().width);
    const text = roots.map((root) => px(getComputedStyle(part(root, "field.label")).fontSize));
    expect(boxes[0]).toBeLessThan(boxes[1]);
    expect(boxes[1]).toBeLessThan(boxes[2]);
    expect(text[0]).toBeLessThan(text[2]);
  });

  it.for([{ size: "sm" }, { size: "sm", labelPlacement: "hidden" }] as const)(
    "has a hit area of at least 24px, centered on the box (%o)",
    async (instance) => {
      const [root] = await checkboxes([instance]);
      const [input, box] = [
        inputOf(root).getBoundingClientRect(),
        boxOf(root).getBoundingClientRect(),
      ];
      expect(input.width).toBeGreaterThanOrEqual(24);
      expect(input.height).toBeGreaterThanOrEqual(24);
      expect(Math.abs(input.left + input.width / 2 - (box.left + box.width / 2))).toBeLessThan(1);
    },
  );

  it("grows the hit area for a coarse pointer, and names system colors for forced colors", async () => {
    const [root] = await checkboxes([{ checked: true }]);
    expect(inputOf(root).className).toContain("pointer-coarse:min-h-ui-hit");
    expect(boxOf(root).className).toContain("]:bg-[Highlight]");
    expect(boxOf(root).className).toContain("]:text-[HighlightText]");
  });
});

describe("Checkbox and what it shows", () => {
  it("fills the box when checked or mixed, and only dashes it when read-only", async () => {
    const [off, on, mixed, locked] = await checkboxes([
      {},
      { checked: true },
      { indeterminate: true },
      { checked: true, readonly: true },
    ]);
    expect(fill(on)).not.toBe(fill(off));
    expect(fill(mixed)).toBe(fill(on));
    expect(fill(locked)).not.toBe(fill(on));
    expect(getComputedStyle(boxOf(locked)).borderTopStyle).toBe("dashed");
  });

  it("shows the mark only when there is something to show", async () => {
    const [off, on] = await checkboxes([{}, { checked: true }]);
    expect(mark(off)).toBe("0");
    expect(mark(on)).toBe("1");
  });

  it("draws a focus ring around the box for the keyboard", async () => {
    const [root] = await checkboxes([{}]);
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(inputOf(root));
    expect(px(getComputedStyle(boxOf(root)).outlineWidth)).toBeGreaterThan(0);
  });
});

describe("Checkbox and the text of its label", () => {
  it("is not toggled by a link in its label, which works on its own", async () => {
    const label = markup('<span>I accept the <a href="#terms" data-test="terms">terms</a></span>');
    const [root] = await checkboxes([{ label }]);
    const link = root.querySelector<HTMLAnchorElement>('[data-test="terms"]');
    await userEvent.click(link!);
    expect(inputOf(root).checked).toBe(false);
    expect(location.hash).toBe("#terms");
    history.replaceState(null, "", location.pathname + location.search);
    await userEvent.click(part(root, "field.label"), { position: { x: 2, y: 2 } });
    expect(inputOf(root).checked).toBe(true);
  });

  it("keeps the box on the first line of a label that wraps, and the messages under its text", async () => {
    const [root] = await checkboxes(
      [{ label: "A label that is long enough to wrap onto more lines", error: "Wrong" }],
      { class: "w-48" },
    );
    const { label, box } = rects(root);
    const line = px(getComputedStyle(part(root, "field.label")).lineHeight);
    expect(label.height).toBeGreaterThan(line * 1.5);
    expect(Math.abs(box.top + box.height / 2 - (label.top + line / 2))).toBeLessThan(1);
    expect(part(root, "field.error").getBoundingClientRect().left).toBe(label.left);
  });

  it("is no wider than its text, so that a press beside it does not toggle", async () => {
    const [root] = await checkboxes([{}], { class: "w-96" });
    expect(part(root, "field.label").getBoundingClientRect().width).toBeLessThan(100);
  });
});
