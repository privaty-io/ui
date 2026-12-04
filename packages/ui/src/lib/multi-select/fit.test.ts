import { describe, expect, it } from "vitest";
import { fitCount } from "./fit.js";

// Tags of 40 with 4 between them, and a count that takes 20.
const tags = (count: number): number[] => Array.from({ length: count }, () => 40);

describe("how many tags fit on the one line of a box", () => {
  it.for([
    [1, 40],
    [2, 84],
    [3, 128],
  ])("shows all %i where they fit exactly, in %i", ([count, room]) => {
    expect(fitCount(tags(count ?? 0), 4, room ?? 0, 20)).toBe(count);
  });

  it("keeps room for the count where not all of them fit", () => {
    // Three need 128. Two and the count need 84 + 4 + 20.
    expect(fitCount(tags(3), 4, 127, 20)).toBe(2);
    expect(fitCount(tags(3), 4, 108, 20)).toBe(2);
    expect(fitCount(tags(3), 4, 107, 20)).toBe(1);
  });

  it("shows all of them where the last one fits and the count would not", () => {
    expect(fitCount([70, 10], 4, 84, 20)).toBe(2);
  });

  it("never shows fewer than one", () => {
    expect(fitCount([200, 40], 4, 100, 20)).toBe(1);
    expect(fitCount([40], 4, 0, 20)).toBe(1);
  });

  it("keeps room for the count where more are chosen than drawn", () => {
    expect(fitCount(tags(2), 4, 84, 20, 5)).toBe(1);
    expect(fitCount(tags(2), 4, 108, 20, 5)).toBe(2);
  });

  it("forgives the parts of a pixel that widths are measured in", () => {
    expect(fitCount([40.2, 40.2], 4, 84, 20)).toBe(2);
  });
});
