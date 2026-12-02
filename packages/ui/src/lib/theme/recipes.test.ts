import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { RecipeDefinition } from "../recipes/recipe.js";
import * as recipes from "./recipes.js";
import { buildProjectCss } from "./theme.fixture.js";

const folder = new URL("recipes/", import.meta.url);
const source = readdirSync(folder)
  .map((file) => readFileSync(new URL(file, folder), "utf8"))
  .join("\n");

function isRecipe(value: unknown): value is RecipeDefinition {
  return typeof value === "object" && value !== null && "name" in value;
}

function classesIn(value: unknown): string[] {
  if (typeof value === "string") return value.split(/\s+/u).filter(Boolean);
  if (Array.isArray(value)) return value.flatMap((entry) => classesIn(entry));
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([key, entry]) =>
      key === "name" ? [] : classesIn(entry),
    );
  }
  return [];
}

const all = Object.values(recipes).filter((value) => isRecipe(value));
const classes = [...new Set(all.flatMap((recipe) => classesIn(recipe)))];

// A class with no rule is `group/button` and its like: a marker other classes refer to.
const markers = new Set(["group/button"]);

describe("the recipes", () => {
  it("have a name each, and no two share one", () => {
    const names = all.map((recipe) => recipe.name);
    expect(names.length).toBeGreaterThan(20);
    expect(new Set(names).size).toBe(names.length);
  });

  it("write every class out in full, where Tailwind's scanner can read it", () => {
    const assembled = classes.filter((name) => !source.includes(name));
    expect(assembled).toEqual([]);
  });

  it("use only classes that Tailwind turns into a rule", async () => {
    const css = await buildProjectCss(classes);
    const withoutRule = classes.filter((name) => {
      if (markers.has(name)) return false;
      // The selector is the class name with every character outside [a-zA-Z0-9_-] escaped.
      const selector = `.${name.replaceAll(/[^\w-]/gu, (character) => `\\${character}`)}`;
      return !css.includes(selector);
    });
    expect(withoutRule).toEqual([]);
  });
});
