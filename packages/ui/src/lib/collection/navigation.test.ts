import { describe, expect, it } from "vitest";
import { firstEnabled, lastEnabled, stepFrom } from "./navigation.js";

const items = [false, true, false, false, true].map((disabled) => ({ disabled }));

describe("moving through a collection", () => {
  it("steps onto the next item that is not disabled", () => {
    expect(stepFrom(items, 0, 1, true)).toBe(2);
    expect(stepFrom(items, 2, 1, true)).toBe(3);
    expect(stepFrom(items, 3, -1, true)).toBe(2);
    expect(stepFrom(items, 2, -1, true)).toBe(0);
  });

  it.for([
    [3, 1, true, 0],
    [0, -1, true, 3],
    [3, 1, false, 3],
    [0, -1, false, 0],
  ] as const)("from %i by %i, wrapping %s, lands on %i", ([from, step, wrap, landed]) => {
    expect(stepFrom(items, from, step, wrap)).toBe(landed);
  });

  it("starts before the first item or after the last when nothing is active", () => {
    expect(stepFrom(items, -1, 1, false)).toBe(0);
    expect(stepFrom(items, -1, -1, false)).toBe(3);
  });

  it("stays where it is when no other item can be stepped onto", () => {
    const alone = [{ disabled: true }, { disabled: false }, { disabled: true }];
    expect(stepFrom(alone, 1, 1, true)).toBe(1);
    expect(stepFrom([{ disabled: true }], -1, 1, true)).toBe(-1);
    expect(stepFrom([], -1, 1, true)).toBe(-1);
  });

  it("finds the first and the last enabled item", () => {
    expect(firstEnabled(items)).toBe(0);
    expect(lastEnabled(items)).toBe(3);
    expect(firstEnabled([{ disabled: true }])).toBe(-1);
    expect(lastEnabled([])).toBe(-1);
  });
});
