import { describe, expect, it } from "vitest";
import * as main from "./index.js";
import * as entry from "./recipes.js";

// `@privaty/ui/recipes`: what a sibling package and a project build their own components with.
describe("the recipes entry", () => {
  it("holds the two functions a component is styled with, and nothing else", () => {
    expect(Object.keys(entry).toSorted()).toEqual(["defineRecipe", "useRecipe"]);
  });

  it("defines a recipe under the name a project overrides it by", () => {
    const recipe = entry.defineRecipe("form", { base: "grid", parts: { actions: "flex" } });
    expect([recipe.name, recipe.base, recipe.parts.actions]).toEqual(["form", "grid", "flex"]);
  });

  it("is kept out of the main entry, which holds what a project configures with", () => {
    expect(["defineRecipe" in main, "useRecipe" in main, "replace" in main]).toEqual([
      false,
      false,
      true,
    ]);
  });
});
