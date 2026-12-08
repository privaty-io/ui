import { readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// What the entries of the package reach: nothing that is not published, and of the other
// packages only what the layering allows. The lint holds the packages apart by name; this
// follows the imports from each entry.

const root = import.meta.dirname;
const entries = ["index.ts"];

function isSource(file: string): boolean {
  return /\.(?:ts|svelte)$/u.test(file) && !/\.(?:test|fixture)\./u.test(file);
}

function importsOf(file: string): string[] {
  const text = readFileSync(file, "utf8");
  return [...text.matchAll(/(?:from|import)\s+"(?<name>[^"]+)"/gu)].map((found) => {
    const name = found.groups?.name ?? "";
    return name.startsWith(".") ? resolve(dirname(file), name.replace(/\.js$/u, ".ts")) : name;
  });
}

/** Every file the entry reaches, and every name of another package it imports on the way. */
function reach(entry: string): { files: string[]; names: string[] } {
  const files = new Set<string>();
  const names = new Set<string>();
  const queue = [join(root, entry)];
  for (const file of queue) {
    if (files.has(file)) continue;
    files.add(file);
    for (const found of importsOf(file)) {
      if (found.startsWith("/")) queue.push(found);
      else names.add(found);
    }
  }
  return { files: [...files].map((file) => relative(root, file)), names: [...names] };
}

describe("the entry of the layouts package", () => {
  it("reaches nothing that is not published", () => {
    const reached = entries.map((entry) => reach(entry).files);
    expect(reached.at(0)?.length).toBeGreaterThan(10);
    expect(reached.map((files) => files.filter((file) => !isSource(file)))).toEqual([[]]);
  });

  it("is built from core alone: no form, no table, no query, no router, no test runner", () => {
    const names = entries.flatMap((entry) => reach(entry).names);
    const refused = names.filter(
      (name) =>
        name.startsWith("@privaty/ui-") ||
        name.includes("query") ||
        name.startsWith("$app/") ||
        name.includes("sveltejs/kit") ||
        name.startsWith("vitest"),
    );
    expect(names).toContain("@privaty/ui");
    expect(refused).toEqual([]);
  });
});
