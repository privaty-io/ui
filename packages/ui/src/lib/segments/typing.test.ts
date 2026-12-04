import { describe, expect, it } from "vitest";
import { segmentLimits } from "../formatting/segments.js";
import { digitOf, stepTo, typeDigit, wrap } from "./typing.js";

describe("a digit typed into a segment", () => {
  it.for([
    ["month", "", "4", "4", true],
    ["month", "", "1", "1", false],
    ["month", "1", "2", "12", true],
    ["month", "1", "5", "5", true],
    ["month", "", "0", "0", false],
    ["day", "", "3", "3", false],
    ["day", "3", "2", "2", false],
    ["day", "0", "0", "00", true],
    ["year", "202", "6", "2026", true],
    ["year", "20", "2", "202", false],
    ["minute", "", "6", "6", true],
  ] as const)("in a %s that holds %j, %s gives %j", ([kind, buffer, digit, digits, done]) => {
    const typed = typeDigit(segmentLimits(kind), buffer, digit);
    expect([typed.digits, typed.value, typed.done]).toEqual([digits, Number(digits), done]);
  });

  it("is full sooner on twelve hours than on twenty-four", () => {
    expect(typeDigit(segmentLimits("hour", 12), "", "2").done).toBe(true);
    expect(typeDigit(segmentLimits("hour", 24), "", "2").done).toBe(false);
    expect(typeDigit(segmentLimits("hour", 24), "", "3").done).toBe(true);
  });

  it("is read in the numerals a keyboard writes", () => {
    expect(["7", "٣", "۹", "４", "a", "/"].map((char) => digitOf(char))).toEqual([
      "7",
      "3",
      "9",
      "4",
      undefined,
      undefined,
    ]);
  });
});

describe("a segment that is stepped", () => {
  it("goes round its range, and never out of it", () => {
    expect(wrap(31, 1, 1, 31)).toBe(1);
    expect(wrap(1, -1, 1, 12)).toBe(12);
    expect(wrap(29, 7, 1, 31)).toBe(5);
    expect(wrap(0, -3, 0, 23)).toBe(21);
  });

  it.for([
    [7, 1, 15, 15],
    [15, 1, 15, 30],
    [7, -1, 15, 0],
    [45, 1, 15, 0],
    [0, -1, 15, 45],
    [59, 1, 1, 0],
    [50, 1, 20, 0],
    [0, -1, 20, 40],
  ] as const)("moves a minute at %i by %i to the next multiple of %i", ([from, by, step, to]) => {
    expect(stepTo(from, by, step, 0, 59)).toBe(to);
  });
});
