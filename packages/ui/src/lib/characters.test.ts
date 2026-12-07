import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// An invisible or look-alike character in source is written as an escape, never as itself.
// No editor shows a slip, so this reads the source of every package and app of the workspace.

const workspace = new URL("../../../../", import.meta.url);
const source = /\.(?:ts|js|svelte|css|html)$/u;
// A no-break space, an en dash, a minus sign, and the marks that take no room at all.
const slip = /[\u00A0\u2013\u2212\u200B-\u200F\u202A-\u202F\u2060\uFEFF]/u;

function folders(group: string): URL[] {
  return readdirSync(new URL(group, workspace), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => new URL(`${group}${entry.name}/src/`, workspace));
}

function slips(folder: URL): string[] {
  const entries = readdirSync(folder, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && source.test(entry.name))
    .flatMap((entry) => {
      const path = `${entry.parentPath}/${entry.name}`;
      const lines = readFileSync(path, "utf8").split("\n");
      return lines.flatMap((line, index) => {
        const found = slip.exec(line)?.[0].codePointAt(0);
        if (found === undefined) return [];
        const code = found.toString(16).toUpperCase().padStart(4, "0");
        return [`${path.slice(workspace.pathname.length)}:${String(index + 1)} U+${code}`];
      });
    });
}

describe("the source of the workspace", () => {
  it("writes every invisible and look-alike character as an escape", () => {
    const all = [...folders("packages/"), ...folders("apps/")];
    expect(all.length).toBeGreaterThan(5);
    expect(all.flatMap((folder) => slips(folder))).toEqual([]);
  });
});
