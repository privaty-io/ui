import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { sizeScope } from "@privaty/ui/recipes";
import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";
import * as recipes from "./recipes.js";

// The classes of this package's recipes, compiled as a project compiles them: Tailwind, then the
// theme of core, whose tokens they read.

const require = createRequire(import.meta.url);
const tailwind = path.join(path.dirname(require.resolve("tailwindcss/package.json")), "index.css");
const coreTheme = require.resolve("@privaty/ui/theme.css");
const source = ["recipes.ts", "nav-recipes.ts", "scaffold-recipes.ts", "shared.ts"]
  .map((file) => readFileSync(new URL(file, import.meta.url), "utf8"))
  .join("\n");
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

const classes = [...new Set(classesIn(Object.values(recipes)))];
// What a size is written with is core's, and stands in core's files.
const borrowed = new Set(classesIn(sizeScope));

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

describe("the recipes of the layouts package", () => {
  it("are found by Tailwind through the package's stylesheet, each under its name", () => {
    expect(stylesheet).toContain('@source "./";');
    expect(Object.values(recipes).map((recipe) => recipe.name)).toEqual([
      "frame",
      "header",
      "footer",
      "page",
      "pageHeader",
      "centeredPage",
      "navGroup",
      "navItem",
      "navList",
      "listDetailPage",
      "sidebarPage",
      "sidebarToggle",
    ]);
  });

  it("declare no token: each is read with its default as the fallback", () => {
    expect(stylesheet.replaceAll(/\/\*.*?\*\//gsu, "")).not.toMatch(/--ui-/u);
  });

  it("writes every class out in full, and each of them becomes a rule", async () => {
    expect(classes.length).toBeGreaterThan(60);
    expect(classes.filter((name) => !borrowed.has(name) && !source.includes(name))).toEqual([]);
    const css = await build(classes);
    expect(classes.filter((name) => ruleOf(css, name) === "")).toEqual([]);
  });

  it("names no color, radius or duration of its own, and has no dark variant", () => {
    const own =
      /^(?:.*:)?(?:(?:bg|text|border|outline|fill|stroke|ring|from|to|via)-(?:black|white|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+)|rounded(?:-[a-z]+)?-(?:none|sm|md|lg|xl|2xl|3xl|full)|rounded|duration-\d+)$/u;
    expect(classes.filter((name) => own.test(name) || name.includes("dark:"))).toEqual([]);
  });
});
