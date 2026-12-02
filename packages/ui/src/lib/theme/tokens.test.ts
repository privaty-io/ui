import { describe, expect, it } from "vitest";
import { theme } from "./theme.fixture.js";
import { uiColors } from "./utility-names.js";

// Every token of the token spec that is not a color or a shadow. Those two kinds are checked
// against the names registered with Tailwind instead.
const sizes = ["sm", "md", "lg"];
const sized = [
  "control-height",
  "control-padding",
  "control-font-size",
  "control-icon",
  "control-floating-height",
  "item-height",
];
const sharedTokens = [
  "font-sans",
  "font-mono",
  ...["xs", "sm", "md", "lg", "xl"].flatMap((step) => [`font-size-${step}`, `line-height-${step}`]),
  ...["normal", "medium", "strong"].map((weight) => `font-weight-${weight}`),
  ...sized.flatMap((name) => sizes.map((size) => `${name}-${size}`)),
  "control-gap",
  "item-padding",
  "gutter",
  "popup-offset",
  "modal-padding",
  "hit-target",
  "hit-target-min",
  "sheet-max-height",
  ...["control", "surface", "popup", "pill"].map((name) => `radius-${name}`),
  "line-width",
  "focus-width",
  "focus-offset",
  ...["fast", "normal", "slow"].map((name) => `duration-${name}`),
  ...["out", "in", "in-out"].map((name) => `ease-${name}`),
  "delay-spinner",
  "compact-breakpoint",
];
const perDensity = [...sized, "field-gap", "tile-padding", "popup-padding"];

describe("tokens", () => {
  it("declares every token that all themes share, and no other", () => {
    const declared = [...theme.shared.keys()].map((name) => name.replace("--ui-", ""));
    expect(declared.toSorted()).toEqual(sharedTokens.toSorted());
  });

  it("declares every token that follows density, in both densities", () => {
    const declared = [...theme.comfortable.keys()].map((name) => name.replace("--ui-", ""));
    expect(declared.toSorted()).toEqual(perDensity.toSorted());
  });

  it("declares every dark value twice, identically", () => {
    expect([...theme.darkFallback]).toEqual([...theme.dark]);
  });

  it("gives every color and shadow token a value in both themes", () => {
    expect([...theme.dark.keys()]).toEqual([...theme.light.keys()]);
  });

  it("has a token behind every color utility, and a utility for every color token", () => {
    const tokens = [...theme.light.keys()]
      .filter((name) => !name.startsWith("--ui-shadow-"))
      .map((name) => name.replace("--ui-", ""));
    expect(tokens.toSorted()).toEqual([...uiColors].toSorted());
  });

  it("declares no token in terms of another, except the current-size tokens", () => {
    const derived = [...theme.source.matchAll(/^\s*(--ui-[\w-]+):\s*var\(--ui-/gmu)].map(
      ([, name]) => name,
    );
    const currentSize = [...theme.comfortable]
      .filter(([, value]) => value.startsWith("var("))
      .map(([name]) => name);
    expect(new Set(derived)).toEqual(new Set(currentSize));
  });

  it("re-points every current-size token to its sm value in the compact scope", () => {
    expect([...theme.compact.keys()]).toEqual([...theme.comfortable.keys()]);
    const repointed = [...theme.compact].filter(([, value]) => value.startsWith("var("));
    expect(repointed.length).toBeGreaterThan(0);
    for (const [name, value] of repointed) expect(value).toBe(`var(${name}-sm)`);
  });

  it("stops movement when reduced motion is requested", () => {
    const reduced = theme.source.slice(theme.source.indexOf("prefers-reduced-motion: reduce"));
    for (const duration of ["fast", "normal", "slow"]) {
      expect(reduced).toContain(`--ui-duration-${duration}: 0s;`);
    }
  });
});
