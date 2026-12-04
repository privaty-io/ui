import { describe, expect, it } from "vitest";
import { fold, foldMapped } from "./text.js";

describe("text as matching sees it", () => {
  it.for([
    ["Montréal", "montreal"],
    ["ZÜRICH", "zurich"],
    ["Côte d’Ivoire", "cote d’ivoire"],
    ["Århus", "arhus"],
    ["plain", "plain"],
    ["", ""],
  ] as const)("folds %s to %s", ([text, folded]) => {
    expect(fold(text)).toBe(folded);
  });

  it("keeps the way back to the original, character by character", () => {
    const { text, from } = foldMapped("Zürich");
    expect(text).toBe("zurich");
    expect(from).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("maps a character that folds to several back to the one it came from", () => {
    // U+01C4 is one character, and lower case of its decomposition is three.
    const original = "aǄb";
    const { text, from } = foldMapped(original);
    expect(text.startsWith("a")).toBe(true);
    expect(text.endsWith("b")).toBe(true);
    expect(from[0]).toBe(0);
    expect(from.at(-2)).toBe(2);
    expect(from.at(-1)).toBe(original.length);
    expect(from).toHaveLength(text.length + 1);
  });

  it("counts a character outside the basic plane as the two units it is", () => {
    const { text, from } = foldMapped("\u{1F600}x");
    expect(text).toBe("\u{1F600}x");
    expect(from).toEqual([0, 0, 2, 3]);
  });
});
