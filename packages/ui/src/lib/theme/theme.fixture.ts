import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { compile } from "tailwindcss";

// What the theme tests share: the stylesheet's source, its blocks parsed into declarations, and
// a compile of a project stylesheet that imports Tailwind and the theme.

const libraryDirectory = path.dirname(import.meta.dirname);
const themeSource = readFileSync(path.join(libraryDirectory, "theme.css"), "utf8");
const tailwindDirectory = path.dirname(
  createRequire(import.meta.url).resolve("tailwindcss/package.json"),
);

interface LoadedStylesheet {
  path: string;
  base: string;
  content: string;
}

function loadStylesheet(id: string, base: string): Promise<LoadedStylesheet> {
  const file =
    id === "tailwindcss" ? path.join(tailwindDirectory, "index.css") : path.resolve(base, id);
  return Promise.resolve({
    path: file,
    base: path.dirname(file),
    content: readFileSync(file, "utf8"),
  });
}

/** Compiles `css` as a stylesheet living in the library directory. */
function compileStylesheet(css: string): ReturnType<typeof compile> {
  return compile(css, { base: libraryDirectory, loadStylesheet });
}

/** The CSS a project gets for these class names, with `extra` appended to its stylesheet. */
async function buildProjectCss(candidates: string[], extra = ""): Promise<string> {
  const compiler = await compileStylesheet(
    `@import "tailwindcss";\n@import "./theme.css";\n${extra}`,
  );
  return compiler.build(candidates);
}

/** The declarations of one utility class in compiled CSS, or "" when it was not generated. */
function utilityRule(css: string, className: string): string {
  const escaped = className.replaceAll(/[^\w-]/gu, (character) => `\\${character}`);
  const start = css.indexOf(`.${escaped} {`);
  return start === -1 ? "" : css.slice(start, css.indexOf("}", start));
}

/** The body of the first block in theme.css that starts with `opening`. */
function block(opening: string): string {
  const start = themeSource.indexOf(opening);
  if (start === -1) throw new Error(`theme.css has no block starting with ${opening}`);
  const open = themeSource.indexOf("{", start);
  let depth = 0;
  for (let index = open; index < themeSource.length; index++) {
    if (themeSource[index] === "{") depth++;
    if (themeSource[index] === "}") depth--;
    if (depth === 0) return themeSource.slice(open + 1, index);
  }
  throw new Error(`unbalanced block: ${opening}`);
}

/** The custom properties declared in a block, by name, in source order. */
function declarations(body: string): Map<string, string> {
  const result = new Map<string, string>();
  for (const [, name, value] of body.matchAll(/(--[\w-]+):\s*([^;]+);/gu)) {
    if (name !== undefined && value !== undefined) {
      result.set(name, value.replaceAll(/\s+/gu, " ").trim());
    }
  }
  return result;
}

const theme = {
  source: themeSource,
  directory: libraryDirectory,
  shared: declarations(block(":root {")),
  light: declarations(block(':root,\n  [data-theme="light"]')),
  dark: declarations(block('[data-theme="dark"] {')),
  darkFallback: declarations(block(":root:not([data-theme])")),
  comfortable: declarations(block(':root,\n  [data-ui-density="comfortable"]')),
  compact: declarations(block('[data-ui-density="compact"]')),
  registered: declarations(block("@theme inline")),
};

export { buildProjectCss, compileStylesheet, theme, utilityRule };
