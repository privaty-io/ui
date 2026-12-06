import { describe, expect, it } from "vitest";
import * as main from "./index.js";
import * as entry from "./recipes.js";

// `@privaty/ui/recipes`: what a sibling package and a project build their own components with.
describe("the recipes entry", () => {
  it("holds what a component gets its classes and its default props with, and nothing else", () => {
    expect(Object.keys(entry).toSorted()).toEqual(["defineRecipe", "useDefaults", "useRecipe"]);
  });

  it("defines a recipe under the name a project overrides it by", () => {
    const recipe = entry.defineRecipe("form", { base: "grid", parts: { actions: "flex" } });
    expect([recipe.name, recipe.base, recipe.parts.actions]).toEqual(["form", "grid", "flex"]);
  });

  it("is kept out of the main entry, which holds what a project configures with", () => {
    const inMain = ["defineRecipe", "useRecipe", "useDefaults", "replace"].map(
      (name) => name in main,
    );
    expect(inMain).toEqual([false, false, false, true]);
  });
});
