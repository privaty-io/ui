import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// What the entries of the package reach: nothing that is not published, and of the other
// packages only what the layering allows. The lint holds the packages apart by name; this
// follows the imports from each entry.

const root = import.meta.dirname;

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

describe("the main entry of the query UI", () => {
  const main = reach("index.ts");

  it("reaches nothing that is not published", () => {
    expect(main.files.length).toBeGreaterThan(5);
    expect(main.files.filter((file) => !isSource(file))).toEqual([]);
  });

  it("is built from core and the engine: no table, no form, no router, no schema library", () => {
    const refused = main.names.filter(
      (name) =>
        name.startsWith("@privaty/ui-") ||
        name.startsWith("$app/") ||
        name.includes("sveltejs/kit") ||
        name.includes("valibot") ||
        name.startsWith("vitest"),
    );
    expect(main.names).toContain("@privaty/query");
    expect(refused).toEqual([]);
  });
});

const fromKit = (name: string): boolean =>
  name.startsWith("$app/") || name.includes("sveltejs/kit");

describe("the SvelteKit entry of the query UI", () => {
  const kit = reach("sveltekit.ts");
  it("reaches nothing that is not published, and no table, form or schema library", () => {
    expect(kit.files.length).toBeGreaterThan(2);
    expect(kit.files.filter((file) => !isSource(file))).toEqual([]);
    expect(
      kit.names.filter(
        (name) =>
          name.startsWith("@privaty/ui-") || name.includes("valibot") || name.startsWith("vitest"),
      ),
    ).toEqual([]);
    expect(kit.names.filter((name) => fromKit(name))).toEqual(["$app/navigation", "$app/state"]);
  });

  it("is the one file that imports SvelteKit's, and the main entry reaches none of its folder", () => {
    const all = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((file) =>
      isSource(file),
    );
    const users = all.filter((file) => importsOf(join(root, file)).some((name) => fromKit(name)));
    expect(users).toEqual(["sveltekit.ts"]);
    expect(reach("index.ts").files.filter((file) => file.startsWith("sveltekit"))).toEqual([]);
  });
});
