import { describe, expect, it } from "vitest";
import { rovingIndex, type RovingOptions } from "./roving.js";

const plain = { altKey: false, ctrlKey: false, metaKey: false };
const items = [{ disabled: false }, { disabled: true }, { disabled: false }, { disabled: false }];
const down: RovingOptions = { orientation: "vertical", wrap: true };
const across: RovingOptions = { orientation: "horizontal", wrap: false };

describe("the index a key leads to among items that take focus", () => {
  it.for([
    ["ArrowDown", 0, 2],
    ["ArrowDown", 3, 0],
    ["ArrowUp", 0, 3],
    ["ArrowUp", 2, 0],
    ["Home", 3, 0],
    ["End", 0, 3],
    ["ArrowDown", -1, 0],
    ["ArrowUp", -1, 3],
  ] as const)("goes for %s from %i to %i, past what is disabled and round the ends", (row) => {
    const [key, from, to] = row;
    expect(rovingIndex({ ...plain, key }, items, from, down)).toBe(to);
  });

  it("stays at an end where it does not wrap", () => {
    expect(rovingIndex({ ...plain, key: "ArrowRight" }, items, 3, across)).toBe(3);
    expect(rovingIndex({ ...plain, key: "ArrowLeft" }, items, 0, across)).toBe(0);
    expect(rovingIndex({ ...plain, key: "ArrowRight" }, items, 0, across)).toBe(2);
  });

  it("leaves the arrows of the other direction, and every other key, alone", () => {
    expect(rovingIndex({ ...plain, key: "ArrowRight" }, items, 0, down)).toBeUndefined();
    expect(rovingIndex({ ...plain, key: "ArrowDown" }, items, 0, across)).toBeUndefined();
    expect(rovingIndex({ ...plain, key: "a" }, items, 0, down)).toBeUndefined();
    expect(
      rovingIndex({ ...plain, key: "ArrowDown", altKey: true }, items, 0, down),
    ).toBeUndefined();
  });

  it("changes the horizontal arrows round where text runs from right to left", () => {
    const rtl = { ...across, rtl: true };
    expect(rovingIndex({ ...plain, key: "ArrowLeft" }, items, 0, rtl)).toBe(2);
    expect(rovingIndex({ ...plain, key: "ArrowRight" }, items, 2, rtl)).toBe(0);
  });

  it("leads nowhere when nothing can be gone to", () => {
    expect(rovingIndex({ ...plain, key: "Home" }, [{ disabled: true }], 0, down)).toBeUndefined();
    expect(rovingIndex({ ...plain, key: "End" }, [], -1, down)).toBeUndefined();
  });
});
