import { describe, expect, it } from "vitest";
import { clamp, stepped } from "./stepping.js";

const free = { min: undefined, max: undefined, step: 1 };

describe("stepped", () => {
  it("moves by the step, on the grid counted from min or from zero", () => {
    expect(stepped(10, 1, 5, { ...free, step: 5 })).toBe(15);
    expect(stepped(10, -1, 5, { ...free, step: 5 })).toBe(5);
    expect(stepped(3, 1, 5, { min: 3, max: undefined, step: 5 })).toBe(8);
    expect(stepped(8, -1, 5, { min: 3, max: undefined, step: 5 })).toBe(3);
    expect(stepped(-2, 1, 1, free)).toBe(-1);
  });

  it("goes to the next grid value from one that is off the grid", () => {
    const fives = { ...free, step: 5 };
    expect(stepped(12, 1, 5, fives)).toBe(15);
    expect(stepped(12, -1, 5, fives)).toBe(10);
    expect(stepped(12, 1, 50, fives)).toBe(60);
    expect(stepped(12, -1, 50, fives)).toBe(-35);
    expect(stepped(-12, 1, 5, fives)).toBe(-10);
    expect(stepped(-12, -1, 5, fives)).toBe(-15);
    expect(stepped(1.5, 1, 1, free)).toBe(2);
    expect(stepped(1.5, -1, 1, free)).toBe(1);
  });

  it("starts from min, max or zero when there is no value", () => {
    expect(stepped(null, 1, 1, free)).toBe(0);
    expect(stepped(null, -1, 1, free)).toBe(0);
    expect(stepped(null, 1, 1, { min: 5, max: 20, step: 1 })).toBe(5);
    expect(stepped(null, -1, 1, { min: 5, max: 20, step: 1 })).toBe(20);
    expect(stepped(null, 1, 1, { min: undefined, max: -3, step: 1 })).toBe(-3);
  });

  it("stops at the limits, also where they are off the grid", () => {
    const limited = { min: 0, max: 12, step: 5 };
    expect(stepped(10, 1, 5, limited)).toBe(12);
    expect(stepped(12, 1, 5, limited)).toBe(12);
    expect(stepped(12, -1, 5, limited)).toBe(10);
    expect(stepped(0, -1, 5, limited)).toBe(0);
    expect(stepped(50, -1, 5, limited)).toBe(12);
  });
});

describe("stepped by decimals and by large steps", () => {
  it("keeps decimal steps exact", () => {
    const tenths = { ...free, step: 0.1 };
    expect(stepped(0.2, 1, 0.1, tenths)).toBe(0.3);
    expect(stepped(0.3, -1, 0.1, tenths)).toBe(0.2);
    expect(stepped(0.07, 1, 0.01, { min: 0, max: 1, step: 0.01 })).toBe(0.08);
    expect(stepped(1.005, 1, 0.01, { ...free, step: 0.01 })).toBe(1.01);
    expect(stepped(0, 1, 1e-7, { ...free, step: 1e-7 })).toBe(1e-7);
    expect(stepped(1, 1, 0.5, { min: 0, max: undefined, step: 0.5 })).toBe(1.5);
  });

  it("moves by a whole number of steps when the large step is not one", () => {
    expect(stepped(0, 1, 12, { ...free, step: 5 })).toBe(10);
    expect(stepped(0, 1, 2, { ...free, step: 5 })).toBe(5);
  });
});

describe("clamp", () => {
  it("brings a value inside the limits that are set", () => {
    expect(clamp(5, { min: 10, max: 20 })).toBe(10);
    expect(clamp(25, { min: 10, max: 20 })).toBe(20);
    expect(clamp(15, { min: 10, max: 20 })).toBe(15);
    expect(clamp(-5, { min: undefined, max: undefined })).toBe(-5);
  });
});
