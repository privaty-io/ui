import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";
import * as recipes from "./recipes.js";

// The classes of this package's recipes, compiled as a project compiles them: Tailwind, then
// the theme of core, whose tokens they read.

const require = createRequire(import.meta.url);
const tailwind = path.join(path.dirname(require.resolve("tailwindcss/package.json")), "index.css");
const coreTheme = require.resolve("@privaty/ui/theme.css");
const source = readFileSync(new URL("recipes.ts", import.meta.url), "utf8");
const stylesheet = readFileSync(new URL("../theme.css", import.meta.url), "utf8");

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

const classes = [...new Set(Object.values(recipes).flatMap((recipe) => classesIn(recipe)))];

async function build(candidates: string[]): Promise<string> {
  const compiler = await compile(`@import "tailwindcss";\n@import "${coreTheme}";`, {
    base: import.meta.dirname,
    loadStylesheet: (id, base) => {
      const file = id === "tailwindcss" ? tailwind : path.resolve(base, id);
      return Promise.resolve({
        path: file,
        base: path.dirname(file),
        content: readFileSync(file, "utf8"),
      });
    },
  });
  return compiler.build(candidates);
}

// The selector of a class is its name with every character outside [a-zA-Z0-9_-] escaped.
function ruleOf(css: string, className: string): string {
  const escaped = className.replaceAll(/[^\w-]/gu, (character) => `\\${character}`);
  const start = css.indexOf(`.${escaped}`);
  return start === -1 ? "" : css.slice(start, css.indexOf("}", start));
}

describe("the recipes of the forms package", () => {
  it("are found by Tailwind through the package's stylesheet", () => {
    expect(stylesheet).toContain('@source "./";');
    expect(Object.values(recipes).map((recipe) => recipe.name)).toEqual(["form", "formError"]);
  });

  it("write every class out in full, and each of them becomes a rule", async () => {
    expect(classes.length).toBeGreaterThan(8);
    expect(classes.filter((name) => !source.includes(name))).toEqual([]);
    const css = await build(classes);
    expect(classes.filter((name) => ruleOf(css, name) === "")).toEqual([]);
  });

  it("take the form's gap from a fieldset's unless the project sets the form's own", async () => {
    const gap = classes.find((name) => name.startsWith("gap-(--ui-form-gap")) ?? "";
    expect(ruleOf(await build([gap]), gap)).toContain(
      "gap: var(--ui-form-gap,var(--ui-fieldset-gap,calc(var(--ui-field-gap) * 3)))",
    );
  });
});
