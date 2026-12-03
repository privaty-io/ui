import { describe, expect, it } from "vitest";
import type { Placement } from "../types.js";
import { availableSize, computeAnchorPosition } from "./compute.js";

const viewport = { width: 1000, height: 800 };
const floating = { width: 200, height: 100 };
// In the middle of the viewport, with room on every side.
const anchor = { x: 450, y: 380, width: 100, height: 40 };

function place(placement: Placement, more: object = {}): { x: number; y: number } {
  const { x, y } = computeAnchorPosition({ anchor, floating, viewport, placement, ...more });
  return { x, y };
}

describe("computeAnchorPosition, the twelve placements", () => {
  it.for([
    ["bottom", 400, 420],
    ["bottom-start", 450, 420],
    ["bottom-end", 350, 420],
    ["top", 400, 280],
    ["top-start", 450, 280],
    ["top-end", 350, 280],
    ["right", 550, 350],
    ["right-start", 550, 380],
    ["right-end", 550, 320],
    ["left", 250, 350],
    ["left-start", 250, 380],
    ["left-end", 250, 320],
  ] as const)("%s", ([placement, x, y]) => {
    expect(place(placement)).toEqual({ x, y });
  });

  it("defaults to bottom, and keeps the offset from the anchor on every side", () => {
    expect(computeAnchorPosition({ anchor, floating, viewport }).placement).toBe("bottom");
    expect(place("bottom", { offset: 6 }).y).toBe(426);
    expect(place("top", { offset: 6 }).y).toBe(274);
    expect(place("right", { offset: 6 }).x).toBe(556);
    expect(place("left", { offset: 6 }).x).toBe(244);
  });

  it("takes a point for an anchor", () => {
    const point = { x: 500, y: 400, width: 0, height: 0 };
    const at = computeAnchorPosition({
      anchor: point,
      floating,
      viewport,
      placement: "bottom-start",
    });
    expect(at).toEqual({ x: 500, y: 400, placement: "bottom-start" });
  });
});

describe("computeAnchorPosition, flipping", () => {
  const low = { ...anchor, y: 700 };
  const high = { ...anchor, y: 20 };

  it("moves to the opposite side when it does not fit and there is more room there", () => {
    const at = computeAnchorPosition({ anchor: low, floating, viewport, placement: "bottom-end" });
    expect(at.placement).toBe("top-end");
    expect(at.y).toBe(600);
    expect(at.x).toBe(350);
  });

  it("stays where it fits, and where the other side has no more room", () => {
    const fits = computeAnchorPosition({ anchor: high, floating, viewport, placement: "bottom" });
    expect(fits.placement).toBe("bottom");
    const tall = { width: 200, height: 900 };
    const middle = { ...anchor, y: 390 };
    const nowhere = computeAnchorPosition({
      anchor: middle,
      floating: tall,
      viewport,
      placement: "top",
    });
    expect(nowhere.placement).toBe("top");
  });

  it("counts the offset and the padding as room that is not there", () => {
    const edge = { ...anchor, y: 800 - 40 - 105 };
    const bare = { anchor: edge, floating, viewport, placement: "bottom" as const };
    expect(computeAnchorPosition({ ...bare, viewportPadding: 0 }).placement).toBe("bottom");
    expect(computeAnchorPosition(bare).placement).toBe("top");
    expect(computeAnchorPosition({ ...bare, viewportPadding: 0, offset: 6 }).placement).toBe("top");
  });

  it("does not flip when told not to, and flips sideways too", () => {
    const off = computeAnchorPosition({ anchor: low, floating, viewport, flip: false });
    expect(off.placement).toBe("bottom");
    const atRight = { ...anchor, x: 880 };
    const side = computeAnchorPosition({
      anchor: atRight,
      floating,
      viewport,
      placement: "right-start",
    });
    expect(side.placement).toBe("left-start");
  });
});

describe("computeAnchorPosition, shifting", () => {
  it("slides along the anchor to keep the padding from the edges", () => {
    expect(place("bottom", { anchor: { ...anchor, x: 10 } }).x).toBe(8);
    expect(place("bottom", { anchor: { ...anchor, x: 950 } }).x).toBe(792);
    expect(place("right", { anchor: { ...anchor, y: 5 } }).y).toBe(8);
    expect(place("bottom", { anchor: { ...anchor, x: 10 }, viewportPadding: 20 }).x).toBe(20);
  });

  it("keeps the leading edge of an element larger than the viewport", () => {
    const wide = { width: 1200, height: 100 };
    expect(place("bottom", { floating: wide }).x).toBe(8);
  });

  it("leaves the element where the anchor puts it when shifting is off", () => {
    expect(place("bottom", { anchor: { ...anchor, x: 10 }, shift: false }).x).toBe(-40);
  });
});

describe("computeAnchorPosition, sizes", () => {
  it("places an element that is to match the anchor by the anchor's width", () => {
    const wide = { ...anchor, x: 300, width: 400 };
    const at = place("bottom-end", { anchor: wide, matchAnchorWidth: true });
    expect(at.x).toBe(300);
    expect(place("bottom-end", { anchor: wide }).x).toBe(500);
  });

  it("says how much room there is at a placement", () => {
    const input = { anchor, floating, viewport, offset: 4 };
    expect(availableSize("bottom", input)).toEqual({ width: 984, height: 368 });
    expect(availableSize("top-start", input)).toEqual({ width: 984, height: 368 });
    expect(availableSize("left", input)).toEqual({ width: 438, height: 784 });
    expect(availableSize("right", { ...input, anchor: { ...anchor, x: 990 } }).width).toBe(0);
  });
});
