import { describe, expect, it } from "vitest";
import { headsFor } from "./aim.js";

// A submenu to the right of the pointer, from 200 to 300 across and 100 to 200 down.
const box = { left: 200, right: 300, top: 100, bottom: 200 };

describe("whether a pointer is heading for a submenu", () => {
  it("is when it moves toward the edge that faces it", () => {
    expect(headsFor({ x: 100, y: 110 }, { x: 110, y: 115 }, box)).toBe(true);
    expect(headsFor({ x: 100, y: 110 }, { x: 110, y: 110 }, box)).toBe(true);
    expect(headsFor({ x: 100, y: 110 }, { x: 110, y: 109 }, box)).toBe(true);
  });

  it("is not when it moves along the rows, or away", () => {
    expect(headsFor({ x: 100, y: 110 }, { x: 100, y: 120 }, box)).toBe(false);
    expect(headsFor({ x: 100, y: 110 }, { x: 90, y: 112 }, box)).toBe(false);
    expect(headsFor({ x: 100, y: 110 }, { x: 102, y: 130 }, box)).toBe(false);
    // Up past the corner of the submenu: steeper than the way to it.
    expect(headsFor({ x: 100, y: 110 }, { x: 105, y: 108 }, box)).toBe(false);
  });

  it("is from the other side as well, for a submenu that opened to the left", () => {
    expect(headsFor({ x: 400, y: 110 }, { x: 390, y: 118 }, box)).toBe(true);
    expect(headsFor({ x: 400, y: 110 }, { x: 410, y: 118 }, box)).toBe(false);
  });

  it("is not for a pointer that rests, or that is over the submenu already", () => {
    expect(headsFor({ x: 100, y: 110 }, { x: 100, y: 110 }, box)).toBe(false);
    expect(headsFor({ x: 250, y: 150 }, { x: 255, y: 150 }, box)).toBe(false);
  });
});
