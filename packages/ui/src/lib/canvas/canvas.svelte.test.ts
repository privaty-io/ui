import { describe, expect, it } from "vitest";
import { markup, part, stage, type Surroundings } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Canvas from "./canvas.svelte";
import type { CanvasProps } from "./types.js";

const twoBoxes = markup('<div data-test="a" style="height: 20px"></div>');

async function canvas(
  props: Partial<CanvasProps> = {},
  surroundings?: Surroundings,
): Promise<HTMLElement> {
  const { container } = await stage(Canvas, [{ children: twoBoxes, ...props }], surroundings);
  return part(container, "canvas");
}

describe("Canvas", () => {
  it("is a div on the canvas color, framed and spaced by the gutter", async () => {
    const element = await canvas();
    const style = getComputedStyle(element);
    expect(element.tagName).toBe("DIV");
    expect(style.padding).toBe("6px");
    expect(style.rowGap).toBe("6px");
    expect(style.columnGap).toBe("6px");
    expect(style.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  });

  it("stacks its children when it is given no classes", async () => {
    const { container } = await stage(Canvas, [
      {
        children: markup(
          '<div><div data-test="a" style="height: 20px"></div><div data-test="b" style="height: 20px"></div></div>',
        ),
        class: "[&>div]:contents",
      },
    ]);
    const first = container.querySelector('[data-test="a"]')?.getBoundingClientRect();
    const second = container.querySelector('[data-test="b"]')?.getBoundingClientRect();
    expect(second?.top).toBe((first?.bottom ?? 0) + 6);
    expect(second?.left).toBe(first?.left);
    expect(second?.width).toBe(first?.width);
  });

  it("is arranged by the grid and flex classes it is given", async () => {
    const grid = await canvas({ class: "grid-cols-3" });
    expect(getComputedStyle(grid).gridTemplateColumns.split(" ")).toHaveLength(3);
    const flex = await canvas({ class: "flex" });
    expect(getComputedStyle(flex).display).toBe("flex");
  });
});

describe("Canvas, its room and what it is given", () => {
  it("does not grow past a bounded cell when what is in it scrolls", async () => {
    const { container } = await stage(
      Canvas,
      [
        {
          children: markup(
            '<div data-test="pane" style="min-height: 0; overflow: auto"><div style="height: 900px"></div></div>',
          ),
          class: "grid-rows-[minmax(0,1fr)]",
        },
      ],
      { class: "grid h-40 grid-rows-[minmax(0,1fr)]" },
    );
    const pane = container.querySelector('[data-test="pane"]');
    expect(part(container, "canvas").getBoundingClientRect().height).toBe(160);
    expect(pane?.scrollHeight).toBeGreaterThan(pane?.clientHeight ?? 0);
  });

  it("follows the gutter in gap and frame, and the canvas padding in the frame alone", async () => {
    const wide = await canvas({}, { class: "[--ui-gutter:20px]" });
    expect(getComputedStyle(wide).padding).toBe("20px");
    expect(getComputedStyle(wide).rowGap).toBe("20px");
    const framed = await canvas({ style: "--ui-canvas-padding: 30px" });
    expect(getComputedStyle(framed).padding).toBe("30px");
    expect(getComputedStyle(framed).rowGap).toBe("6px");
  });

  it("passes other props to its root, binds it as ref, and lets class win", async () => {
    const { container, refs } = await stage(
      Canvas,
      [{ children: twoBoxes, id: "page", class: "p-10" }],
      { bindRefs: true },
    );
    const element = part(container, "canvas");
    expect(element.id).toBe("page");
    expect(refs()).toEqual([element]);
    expect(getComputedStyle(element).padding).toBe("40px");
  });

  it("is restyled by a recipe override", async () => {
    const element = await canvas({}, { config: { recipes: { canvas: { base: "gap-10" } } } });
    expect(getComputedStyle(element).rowGap).toBe("40px");
  });
});
