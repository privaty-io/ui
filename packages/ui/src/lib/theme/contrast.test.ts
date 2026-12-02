import { describe, expect, it } from "vitest";
import { theme } from "./theme.fixture.js";

// Tokens that carry text or a boundary are opaque oklch colors, so their contrast ratios can be
// worked out from the stylesheet alone.

function toLinearRgb(value: string): [number, number, number] {
  const match = /^oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)$/u.exec(value);
  if (!match) throw new Error(`not an opaque oklch color: ${value}`);
  const lightness = Number(match[1]) / 100;
  const chroma = Number(match[2]);
  const hue = (Number(match[3]) * Math.PI) / 180;
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function luminance(value: string): number {
  const [red, green, blue] = toLinearRgb(value).map((channel) => Math.min(1, Math.max(0, channel)));
  return 0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0);
}

function contrast(first: string, second: string): number {
  const lighter = Math.max(luminance(first), luminance(second));
  const darker = Math.min(luminance(first), luminance(second));
  return (lighter + 0.05) / (darker + 0.05);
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
    const first = tokens.get(`--ui-${foreground}`);
    const second = tokens.get(`--ui-${background}`);
    if (first === undefined || second === undefined) {
      throw new Error(`missing token: ${foreground} or ${background}`);
    }
    return contrast(first, second);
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
