import { describe, expect, it } from "vitest";
import { theme } from "./theme.fixture.js";

// Tokens that carry text or a boundary are opaque oklch colors, so their contrast ratios can be
// worked out from the stylesheet alone.

type Lab = [lightness: number, a: number, b: number];

function toOklab(value: string): Lab {
  const match = /^oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)$/u.exec(value);
  if (!match) throw new Error(`not an opaque oklch color: ${value}`);
  const chroma = Number(match[2]);
  const hue = (Number(match[3]) * Math.PI) / 180;
  return [Number(match[1]) / 100, chroma * Math.cos(hue), chroma * Math.sin(hue)];
}

function luminance([lightness, a, b]: Lab): number {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const [red, green, blue] = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((channel) => Math.min(1, Math.max(0, channel)));
  return 0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0);
}

function contrast(first: Lab, second: Lab): number {
  const lighter = Math.max(luminance(first), luminance(second));
  const darker = Math.min(luminance(first), luminance(second));
  return (lighter + 0.05) / (darker + 0.05);
}

/** What `color-mix(in oklab, first, second share%)` gives. */
function mix(first: Lab, second: Lab, share: number): Lab {
  return [0, 1, 2].map((axis) => {
    const from = first[axis] ?? 0;
    return from + ((second[axis] ?? 0) - from) * share;
  }) as Lab;
}

type Tokens = Map<string, string>;

function color(tokens: Tokens, name: string): Lab {
  const value = tokens.get(`--ui-${name}`);
  if (value === undefined) throw new Error(`missing token: ${name}`);
  return toOklab(value);
}

const restingSurfaces = ["surface", "raised", "sunken"];
const everySurface = ["canvas", ...restingSurfaces];
const tones = ["neutral", "accent", "info", "positive", "warning", "critical"];
const boundaries = [
  "line-control",
  "line-control-hover",
  "focus",
  ...tones.map((tone) => `${tone}-line`),
];

describe.each([
  ["light", theme.light],
  ["dark", theme.dark],
])("contrast in the %s theme", (_name, tokens) => {
  function ratio(foreground: string, background: string): number {
    return contrast(color(tokens, foreground), color(tokens, background));
  }

  it.each(["text", "muted", "subtle"])("%s reads on every resting surface", (text) => {
    for (const surface of restingSurfaces) {
      expect(ratio(text, surface), `${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("default and muted text read on the canvas", () => {
    expect(ratio("text", "canvas")).toBeGreaterThanOrEqual(4.5);
    expect(ratio("muted", "canvas")).toBeGreaterThanOrEqual(4.5);
  });

  it("text reads on the inverse surface", () => {
    expect(ratio("on-inverse", "inverse")).toBeGreaterThanOrEqual(4.5);
  });

  it.each(tones)("the %s tone reads as a fill and as a soft background", (tone) => {
    expect(ratio(`on-${tone}`, tone)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(`on-${tone}-soft`, `${tone}-soft`)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(tones)("the %s fill reads while hovered and pressed", (tone) => {
    expect(ratio(`on-${tone}`, `${tone}-hover`)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(`on-${tone}`, `${tone}-active`)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(boundaries)("%s stands out from every surface it can sit on", (boundary) => {
    for (const surface of everySurface) {
      expect(ratio(boundary, surface), `${boundary} on ${surface}`).toBeGreaterThanOrEqual(3);
    }
  });
});

// The pairings the components make beyond a tone on its own fill.
describe.each([
  ["light", theme.light],
  ["dark", theme.dark],
])("contrast of what the components pair in the %s theme", (_name, tokens) => {
  function ratio(foreground: string, background: string): number {
    return contrast(color(tokens, foreground), color(tokens, background));
  }

  // A critical button without a fill, an outline badge, the title of an outline alert.
  it.each(tones)("the soft text of the %s tone reads on every surface", (tone) => {
    for (const surface of everySurface) {
      expect(ratio(`on-${tone}-soft`, surface), surface).toBeGreaterThanOrEqual(4.5);
    }
  });

  // The body of an alert.
  it.each(tones)("default text reads on the %s wash", (tone) => {
    expect(ratio("text", `${tone}-soft`)).toBeGreaterThanOrEqual(4.5);
  });

  // The dot of a badge, the fill of a progress bar on its sunken track.
  it.each(tones)("the %s fill stands out as a mark on every surface", (tone) => {
    for (const surface of everySurface) {
      expect(ratio(tone, surface), surface).toBeGreaterThanOrEqual(3);
    }
  });

  it("critical text reads on the pressed wash of a critical button", () => {
    const pressed = mix(color(tokens, "critical-soft"), color(tokens, "critical"), 0.15);
    expect(contrast(color(tokens, "on-critical-soft"), pressed)).toBeGreaterThanOrEqual(4.5);
  });
});
