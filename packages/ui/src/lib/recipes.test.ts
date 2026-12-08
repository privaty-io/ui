import { describe, expect, it } from "vitest";
import * as main from "./index.js";
import * as entry from "./recipes.js";

// `@privaty/ui/recipes`: what a sibling package and a project build their own components with.
describe("the recipes entry", () => {
  it("holds what a component gets its classes and its default props with, and nothing else", () => {
    expect(Object.keys(entry).toSorted()).toEqual([
      "defineRecipe",
      "pressableRecipe",
      "sizeScope",
      "useDefaults",
      "useRecipe",
    ]);
  });

  it("holds the two recipes of core's own that a sibling's component is built with", () => {
    expect([entry.pressableRecipe.name, Object.keys(entry.sizeScope)]).toEqual([
      "pressable",
      ["sm", "md", "lg"],
    ]);
  });

  it("defines a recipe under the name a project overrides it by", () => {
    const recipe = entry.defineRecipe("form", { base: "grid", parts: { actions: "flex" } });
    expect([recipe.name, recipe.base, recipe.parts.actions]).toEqual(["form", "grid", "flex"]);
  });

  it("is kept out of the main entry, which holds what a project configures with", () => {
    const names = ["defineRecipe", "useRecipe", "useDefaults", "pressableRecipe", "sizeScope"];
    expect(names.map((name) => name in main)).toEqual([false, false, false, false, false]);
    expect(["replace", "revealAlong"].map((name) => name in main)).toEqual([true, true]);
  });
});
