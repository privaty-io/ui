import { describe, expect, it } from "vitest";
import { defaultUiConfig } from "../config/defaults.js";
import { classMergerFor, cn } from "./cn.js";

describe("cn", () => {
  it("joins strings, arrays and conditions, skipping falsy values", () => {
    expect(cn("a", ["b", { c: true, d: false }], null, undefined, false, "e")).toBe("a b c e");
  });

  it("lets a later class replace an earlier one that sets the same thing", () => {
    expect(cn("px-3", "px-4")).toBe("px-4");
  });

  it.each([
    ["bg-ui-surface", "bg-red-500"],
    ["text-ui-muted", "text-red-500"],
    ["border-ui-line", "border-red-500"],
    ["h-ui-control", "h-10"],
    ["px-ui-control", "px-4"],
    ["gap-ui-control", "gap-2"],
    ["size-ui-icon", "size-5"],
    ["min-h-ui-item", "min-h-8"],
    ["p-ui-tile", "p-4"],
    ["rounded-ui-control", "rounded-none"],
    ["shadow-ui-popup", "shadow-none"],
    ["font-ui-sans", "font-serif"],
    ["font-ui-medium", "font-bold"],
    ["text-ui-sm", "text-lg"],
    ["duration-ui-fast", "duration-300"],
    ["ease-ui-out", "ease-linear"],
    ["border-ui", "border-2"],
  ])("a project class replaces %s", (ours, theirs) => {
    expect(cn(ours, theirs)).toBe(theirs);
    expect(cn(theirs, ours)).toBe(ours);
  });
});

describe("cn and the line width", () => {
  it.each(["x", "y", "s", "e", "bs", "be", "t", "r", "b", "l"])(
    "knows the line width on one side: border-%s-ui",
    (side) => {
      expect(cn(`border-${side}-ui`, "border-ui-line")).toBe(`border-${side}-ui border-ui-line`);
      expect(cn(`border-${side}-ui`, `border-${side}-2`)).toBe(`border-${side}-2`);
      expect(cn(`border-${side}-2`, `border-${side}-ui`)).toBe(`border-${side}-ui`);
    },
  );

  it("knows the line width between children", () => {
    expect(cn("divide-y-ui", "divide-ui-line")).toBe("divide-y-ui divide-ui-line");
    expect(cn("divide-y-ui", "divide-y-2")).toBe("divide-y-2");
  });

  it("keeps a ui- font size next to a ui- text color", () => {
    expect(cn("text-ui-sm", "text-ui-muted")).toBe("text-ui-sm text-ui-muted");
  });

  it("replaces one ui- utility with another of the same kind", () => {
    expect(cn("bg-ui-surface", "bg-ui-raised")).toBe("bg-ui-raised");
    expect(cn("text-ui-sm", "text-ui-lg")).toBe("text-ui-lg");
    expect(cn("h-ui-control", "h-ui-control-lg")).toBe("h-ui-control-lg");
  });
});

describe("a project's own theme names", () => {
  it("are kept next to a ui- utility of the same kind when cn does not know them", () => {
    expect(cn("rounded-ui-control", "rounded-brand")).toBe("rounded-ui-control rounded-brand");
  });

  it("replace it once the project lists them", () => {
    const merge = classMergerFor({ theme: { radius: ["brand"], text: ["display"] } });
    expect(merge("rounded-ui-control", "rounded-brand")).toBe("rounded-brand");
    expect(merge("text-ui-sm", "text-display")).toBe("text-display");
    expect(merge("bg-ui-surface", "bg-red-500")).toBe("bg-red-500");
  });

  it("build one merging function per set of names", () => {
    const groups = { theme: { radius: ["brand"] } };
    expect(classMergerFor(groups)).toBe(classMergerFor(groups));
    // A config without class groups of its own.
    expect(classMergerFor(defaultUiConfig.classGroups)).toBe(cn);
  });
});
