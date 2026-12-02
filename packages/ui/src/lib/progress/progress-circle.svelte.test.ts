import { describe, expect, it } from "vitest";
import { part, px, stage, type Surroundings } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Progress from "./progress.svelte";
import type { ProgressProps } from "./types.js";

async function ring(props: ProgressProps = {}, surroundings?: Surroundings): Promise<HTMLElement> {
  const { container } = await stage(
    Progress,
    [{ variant: "circle", label: "Upload", ...props }],
    surroundings,
  );
  return part(container, "progress");
}

function dashes(root: HTMLElement): number[] {
  const indicator = part(root, "progress.indicator");
  return getComputedStyle(indicator)
    .strokeDasharray.split(/[\s,]+/u)
    .map((length) => px(length));
}

describe("Progress as a ring", () => {
  it("is the same progressbar, drawn as an arc that starts at the top", async () => {
    const root = await ring({ value: 40 });
    const track = part(root, "progress.track");
    const svg = track.querySelector("svg");
    expect(root.dataset.variant).toBe("circle");
    expect(track.getAttribute("role")).toBe("progressbar");
    expect(track.getAttribute("aria-valuenow")).toBe("40");
    expect(track.getAttribute("aria-valuetext")).toBe("40%");
    expect(track.getAttribute("aria-labelledby")).toBe(part(root, "progress.label").id);
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg && getComputedStyle(svg).rotate).toBe("-90deg");
    expect(part(root, "progress.indicator").tagName.toLowerCase()).toBe("circle");
  });

  it("covers its value's share of the ring", async () => {
    expect(dashes(await ring({ value: 40 }))).toEqual([0.4, 1]);
    expect(dashes(await ring({ value: 3, max: 4 }))).toEqual([0.75, 1]);
    const empty = await ring({ value: 0 });
    // A round line end would leave a dot at zero.
    expect(getComputedStyle(part(empty, "progress.indicator")).opacity).toBe("0");
  });

  it("draws the ring and the arc on one circle inside its box", async () => {
    const root = await ring({ value: 40, size: "md" });
    const outline = part(root, "progress.ring") as unknown as SVGCircleElement;
    const arc = part(root, "progress.indicator") as unknown as SVGCircleElement;
    // 36 px across, less half the 4 px line on each side.
    expect(outline.getBBox().width).toBeCloseTo(32, 0);
    expect(arc.getBBox().width).toBeCloseTo(32, 0);
    expect(getComputedStyle(outline).strokeWidth).toBe("4px");
    expect(getComputedStyle(outline).fill).toBe("none");
  });

  it("turns a partial arc while the length is unknown", async () => {
    const root = await ring({ value: null });
    const indicator = getComputedStyle(part(root, "progress.indicator"));
    expect(part(root, "progress.track").hasAttribute("aria-valuenow")).toBe(false);
    expect(indicator.animationName).toBe("ui-spin");
    expect(dashes(root)[0]).toBeGreaterThan(0);
    expect(dashes(root)[0]).toBeLessThan(1);
  });
});

describe("Progress ring sizes", () => {
  it("has three diameters, and keeps them in a wider room", async () => {
    const widths: number[] = [];
    for (const size of ["sm", "md", "lg"] as const) {
      // oxlint-disable-next-line no-await-in-loop -- one render at a time, each replaces the last
      const root = await ring(
        { value: 40, size, labelPlacement: "hidden" },
        { class: "w-[600px]" },
      );
      const box = part(root, "progress.track").getBoundingClientRect();
      expect(box.width).toBe(box.height);
      widths.push(box.width);
      expect(root.getBoundingClientRect().width).toBe(box.width);
    }
    expect(widths).toEqual([16, 36, 72]);
  });

  it("shows its value in the middle, where there is room for it", async () => {
    const large = await ring({ value: 40, size: "lg", showValue: true });
    const value = part(large, "progress.value");
    const box = value.getBoundingClientRect();
    const track = part(large, "progress.track").getBoundingClientRect();
    expect(value.textContent).toBe("40%");
    expect(part(large, "progress.track").contains(value)).toBe(true);
    expect((box.left + box.right) / 2).toBeCloseTo((track.left + track.right) / 2, 0);
    expect((box.top + box.bottom) / 2).toBeCloseTo((track.top + track.bottom) / 2, 0);

    const small = await ring({ value: 40, size: "sm", showValue: true });
    expect(getComputedStyle(part(small, "progress.value")).display).toBe("none");
    expect(part(small, "progress.track").getAttribute("aria-valuetext")).toBe("40%");
  });
});
