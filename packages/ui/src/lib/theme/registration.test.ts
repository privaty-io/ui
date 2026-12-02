import { describe, expect, it } from "vitest";
import { buildProjectCss, compileStylesheet, theme, utilityRule } from "./theme.fixture.js";
import {
  uiColors,
  uiDurations,
  uiEasings,
  uiFonts,
  uiFontWeights,
  uiRadii,
  uiShadows,
  uiSpacing,
  uiTextSizes,
} from "./utility-names.js";

/** Names registered under a Tailwind theme namespace such as `--color-ui-`. */
function registeredUnder(prefix: string, exclude?: string): string[] {
  return [...theme.registered.keys()]
    .filter((key) => key.startsWith(prefix) && !key.includes("--line-height"))
    .filter((key) => exclude === undefined || !key.startsWith(exclude))
    .map((key) => key.slice(prefix.length))
    .toSorted();
}

describe("names registered with Tailwind", () => {
  it.each([
    ["--color-ui-", uiColors],
    ["--text-ui-", uiTextSizes],
    ["--font-weight-ui-", uiFontWeights],
    ["--radius-ui-", uiRadii],
    ["--shadow-ui-", uiShadows],
    ["--transition-duration-ui-", uiDurations],
    ["--ease-ui-", uiEasings],
  ] as const)("are exactly the ones listed for %s", (prefix, names) => {
    expect(registeredUnder(prefix)).toEqual([...names].toSorted());
  });

  it("are exactly the ones listed for fonts", () => {
    expect(registeredUnder("--font-ui-", "--font-weight-")).toEqual([...uiFonts].toSorted());
  });

  it("are exactly the ones listed for sizing and spacing", () => {
    const found = [...theme.registered.keys()]
      .map((key) => /^--(?:height|padding|gap|size|spacing)-ui-(.+)$/u.exec(key)?.[1])
      .filter((name) => name !== undefined);
    expect([...new Set(found)].toSorted()).toEqual([...uiSpacing].toSorted());
  });

  it("each point straight at a token that exists", () => {
    const tokens = new Set(
      [...theme.source.matchAll(/^\s*(--ui-[\w-]+):/gmu)].map(([, name]) => name),
    );
    for (const [key, value] of theme.registered) {
      const token = /^var\((--ui-[\w-]+)\)$/u.exec(value)?.[1] ?? "";
      expect(tokens.has(token), `${key}: ${value}`).toBe(true);
    }
  });
});

describe("utilities", () => {
  it.each([
    ["bg-ui-surface", "background-color: var(--ui-surface)"],
    ["text-ui-muted", "color: var(--ui-muted)"],
    ["border-ui-line", "border-color: var(--ui-line)"],
    ["ring-ui-focus", "--tw-ring-color: var(--ui-focus)"],
    ["bg-ui-critical-soft", "background-color: var(--ui-critical-soft)"],
    ["rounded-ui-control", "border-radius: var(--ui-radius-control)"],
    ["shadow-ui-popup", "--tw-shadow: var(--ui-shadow-popup)"],
    ["font-ui-sans", "font-family: var(--ui-font-sans)"],
    ["font-ui-medium", "font-weight: var(--ui-font-weight-medium)"],
    ["text-ui-sm", "font-size: var(--ui-font-size-sm)"],
    ["text-ui-sm", "var(--ui-line-height-sm)"],
    ["text-ui-control", "font-size: var(--ui-control-font-size)"],
    ["h-ui-control", "height: var(--ui-control-height)"],
    ["h-ui-control-lg", "height: var(--ui-control-height-lg)"],
    ["h-ui-control-floating", "height: var(--ui-control-floating-height)"],
    ["px-ui-control", "padding-inline: var(--ui-control-padding)"],
    ["gap-ui-control", "gap: var(--ui-control-gap)"],
    ["size-ui-icon", "width: var(--ui-control-icon)"],
    ["min-h-ui-item", "min-height: var(--ui-item-height)"],
    ["px-ui-item", "padding-inline: var(--ui-item-padding)"],
    ["p-ui-tile", "padding: var(--ui-tile-padding)"],
    ["gap-ui-gutter", "gap: var(--ui-gutter)"],
    ["gap-ui-field", "gap: var(--ui-field-gap)"],
    ["p-ui-popup", "padding: var(--ui-popup-padding)"],
    ["p-ui-modal", "padding: var(--ui-modal-padding)"],
    ["min-h-ui-hit", "min-height: var(--ui-hit-target)"],
    ["min-w-ui-hit-min", "min-width: var(--ui-hit-target-min)"],
    ["max-h-ui-sheet", "max-height: var(--ui-sheet-max-height)"],
    ["duration-ui-fast", "transition-duration: var(--ui-duration-fast)"],
    ["ease-ui-out", "transition-timing-function: var(--ui-ease-out)"],
    ["border-ui", "border-width: var(--ui-line-width)"],
    ["border-b-ui", "border-bottom-width: var(--ui-line-width)"],
    ["outline-ui-focus", "outline-color: var(--ui-focus)"],
    ["text-ui-control-lg", "font-size: var(--ui-control-font-size-lg)"],
    ["min-h-ui-item-sm", "min-height: var(--ui-item-height-sm)"],
    ["rounded-ui-pill", "border-radius: var(--ui-radius-pill)"],
  ])("%s reads its token where it is used", async (className, declaration) => {
    const css = await buildProjectCss([className]);
    expect(utilityRule(css, className)).toContain(declaration);
  });
});

describe("the stylesheet as a whole", () => {
  it("puts the tokens in the theme layer, so anything a project writes wins", async () => {
    const css = await buildProjectCss([]);
    for (const marker of ["--ui-surface:", '[data-theme="dark"]', '[data-ui-density="compact"]']) {
      const at = css.indexOf(marker);
      expect(at, marker).toBeGreaterThan(-1);
      const layer = css.lastIndexOf("@layer ", at);
      expect(css.slice(layer, layer + "@layer theme {".length), marker).toBe("@layer theme {");
    }
  });

  it("makes the font tokens the page's default fonts", async () => {
    const css = await buildProjectCss([]);
    expect(css).toMatch(/html,\s*:host\s*\{[^}]*font-family: var\(--ui-font-sans,/u);
    expect(css).toMatch(/code,[^{]*\{[^}]*font-family: var\(--ui-font-mono,/u);
  });

  it("has Tailwind scan the library's own directory for classes", async () => {
    const compiler = await compileStylesheet(`@import "./theme.css";`);
    expect(compiler.sources).toContainEqual(
      expect.objectContaining({ base: theme.directory, pattern: "./" }),
    );
  });
});

describe("the compact breakpoint", () => {
  const candidates = [
    "max-ui-compact:hidden",
    "ui-compact:flex",
    "@max-ui-compact:hidden",
    "@ui-compact:flex",
  ];

  it("gives viewport and container variants at 40rem by default", async () => {
    const css = await buildProjectCss(candidates);
    expect(css).toContain("@media (width < 40rem)");
    expect(css).toContain("@media (width >= 40rem)");
    expect(css).toContain("@container (width < 40rem)");
    expect(css).toContain("@container (width >= 40rem)");
  });

  it("publishes the value for script, without any utility using it", async () => {
    const css = await buildProjectCss([]);
    expect(css).toContain("--ui-compact-breakpoint: var(--breakpoint-ui-compact)");
    expect(css).toContain("--breakpoint-ui-compact: 40rem");
  });

  it("moves all four variants and the published value when a project overrides it", async () => {
    const css = await buildProjectCss(candidates, "@theme { --breakpoint-ui-compact: 48rem; }");
    expect(css).not.toContain("40rem");
    expect(css).toContain("@media (width < 48rem)");
    expect(css).toContain("@media (width >= 48rem)");
    expect(css).toContain("@container (width < 48rem)");
    expect(css).toContain("@container (width >= 48rem)");
    expect(css).toContain("--breakpoint-ui-compact: 48rem");
  });
});
