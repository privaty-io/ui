import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Who may know of whom inside the package: the main entry reaches nothing of SvelteKit's, and
// the controller reaches no backend. The lint holds packages apart, not the folders of one.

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

const fromKit = (name: string): boolean =>
  name.startsWith("$app/") || name.includes("sveltejs/kit");

describe("the folders of the forms package", () => {
  it("keep SvelteKit out of the main entry", () => {
    const main = reach("index.ts");
    expect(main.files.length).toBeGreaterThan(10);
    expect(main.files.filter((file) => file.startsWith("sveltekit"))).toEqual([]);
    expect(main.names.filter((name) => fromKit(name))).toEqual([]);
  });

  it("import SvelteKit's from its entry alone", () => {
    const all = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((file) =>
      isSource(file),
    );
    const users = all.filter((file) => importsOf(join(root, file)).some((name) => fromKit(name)));
    expect(users.filter((file) => !file.startsWith("sveltekit"))).toEqual([]);
    expect(users).toContain("sveltekit.ts");
  });

  it("keep the testing entry, and the test runner it imports, out of the other two", () => {
    const tested = (entry: string): string[] => {
      const { files, names } = reach(entry);
      return [...files.filter((file) => file.startsWith("testing")), ...names].filter(
        (name) => name.startsWith("testing") || name.startsWith("vitest"),
      );
    };
    expect([tested("index.ts"), tested("sveltekit.ts")]).toEqual([[], []]);
    const testing = reach("testing.ts");
    expect(testing.names).toContain("vitest");
    expect(testing.files.filter((file) => file.startsWith("sveltekit"))).toEqual([]);
    expect(testing.names.filter((name) => fromKit(name))).toEqual([]);
  });

  it("reach nothing from an entry that is not published", () => {
    const unpublished = ["index.ts", "sveltekit.ts", "testing.ts"].map((entry) =>
      reach(entry).files.filter((file) => !isSource(file)),
    );
    expect(unpublished).toEqual([[], [], []]);
  });

  it("keep the controller from knowing which backend it holds", () => {
    const files = readdirSync(join(root, "controller"), { encoding: "utf8" }).filter((file) =>
      isSource(file),
    );
    const reached = files.flatMap((file) => importsOf(join(root, "controller", file)));
    const backends = reached.filter((name) =>
      /function-backend|remote-backend|\/sveltekit/u.test(name),
    );
    expect(files.length).toBeGreaterThan(8);
    expect(backends).toEqual([]);
  });
});
