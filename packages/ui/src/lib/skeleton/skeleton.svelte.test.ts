import { describe, expect, it } from "vitest";
import { part, parts, px, stage, type Surroundings } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Skeleton from "./skeleton.svelte";
import type { SkeletonProps } from "./types.js";

async function skeletons(
  instances: SkeletonProps[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const { container } = await stage(Skeleton, instances, surroundings);
  return parts(container, "skeleton");
}

describe("Skeleton", () => {
  it("is a visible block with no classes: full width and as tall as a control", async () => {
    const [block] = await skeletons([{}], { class: "w-60" });
    const style = getComputedStyle(block);
    expect(block.dataset.variant).toBe("block");
    expect(block.getBoundingClientRect().width).toBe(240);
    expect(block.getBoundingClientRect().height).toBe(36);
    expect(style.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(style.animationName).toBe("ui-pulse");
    expect(block.classList.contains("motion-reduce:animate-none")).toBe(true);
    // Forced colors would paint the fill in the color of the page.
    expect(block.classList.contains("forced-colors:bg-[GrayText]")).toBe(true);
  });

  it("is resized by the classes it is given", async () => {
    const [block] = await skeletons([{ class: "h-24 w-32" }]);
    expect(block.getBoundingClientRect().width).toBe(128);
    expect(block.getBoundingClientRect().height).toBe(96);
  });

  it("stays round as a circle, at any size", async () => {
    const [plain, large] = await skeletons([
      { variant: "circle" },
      { variant: "circle", class: "size-20" },
    ]);
    for (const circle of [plain, large]) {
      const { width, height } = circle.getBoundingClientRect();
      expect(width).toBe(height);
      expect(px(getComputedStyle(circle).borderTopLeftRadius)).toBeGreaterThan(width / 2);
    }
    expect(plain.getBoundingClientRect().width).toBe(36);
    expect(large.getBoundingClientRect().width).toBe(80);
  });

  it("is hidden from assistive technology whatever it is told, and takes no focus", async () => {
    const [skeleton] = await skeletons([{ "aria-hidden": "false", variant: "text", lines: 2 }]);
    expect(skeleton.getAttribute("aria-hidden")).toBe("true");
    expect(skeleton.querySelector("[tabindex], a, button")).toBeNull();
    expect(skeleton.tabIndex).toBe(-1);
  });
});

describe("a text Skeleton", () => {
  it("takes exactly the room of the lines of text it stands for", async () => {
    const [text] = await skeletons([{ variant: "text", lines: 3 }], {
      class: "w-60 text-[16px] leading-[24px]",
    });
    const lines = parts(text, "skeleton.line");
    expect(lines).toHaveLength(3);
    expect(text.getBoundingClientRect().height).toBe(72);
    expect(lines.map((line) => line.getBoundingClientRect().height)).toEqual([24, 24, 24]);
    expect(lines.map((line) => line.getBoundingClientRect().width)).toEqual([240, 240, 144]);
  });

  it("draws a bar about as tall as the letters in each line, and pulses it", async () => {
    const [text] = await skeletons([{ variant: "text" }], { class: "text-[20px] leading-[30px]" });
    const bar = getComputedStyle(part(text, "skeleton.line"), "::before");
    expect(bar.height).toBe("14px");
    expect(bar.animationName).toBe("ui-pulse");
    expect(bar.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    // The root is only the stack.
    expect(getComputedStyle(text).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(getComputedStyle(text).animationName).toBe("none");
  });

  it("keeps a single line at full width, and reads odd counts as whole lines", async () => {
    const [single, none, fraction] = await skeletons(
      [{ variant: "text" }, { variant: "text", lines: 0 }, { variant: "text", lines: 2.7 }],
      { class: "w-60" },
    );
    expect(parts(single, "skeleton.line")).toHaveLength(1);
    expect(part(single, "skeleton.line").getBoundingClientRect().width).toBe(240);
    expect(parts(none, "skeleton.line")).toHaveLength(1);
    expect(parts(fraction, "skeleton.line")).toHaveLength(2);
  });
});

describe("Skeleton and what it is given", () => {
  it("passes other props to its root, binds it as ref, and gives each line its classes", async () => {
    const { container, refs } = await stage(
      Skeleton,
      [{ variant: "text", lines: 2, id: "loading", class: "max-w-40", classes: { line: "mark" } }],
      { bindRefs: true },
    );
    const skeleton = part(container, "skeleton");
    expect(skeleton.id).toBe("loading");
    expect(refs()).toEqual([skeleton]);
    expect(getComputedStyle(skeleton).maxWidth).toBe("160px");
    expect(parts(skeleton, "skeleton.line").map((line) => line.classList.contains("mark"))).toEqual(
      [true, true],
    );
  });

  it("takes default props from config", async () => {
    const [fromConfig, own] = await skeletons([{}, { variant: "circle" }], {
      config: { defaults: { Skeleton: { variant: "text", lines: 4 } } },
    });
    expect(fromConfig.dataset.variant).toBe("text");
    expect(parts(fromConfig, "skeleton.line")).toHaveLength(4);
    expect(own.dataset.variant).toBe("circle");
  });
});
