// The names behind the ui- utilities that theme.css registers with Tailwind. `cn` needs them to
// know which utilities replace each other, and registration.test.ts keeps this file and theme.css
// equal.
// A name here is used as `<utility>-ui-<name>`: `bg-ui-surface`, `h-ui-control-lg`.

export const uiColors = [
  "canvas",
  "surface",
  "raised",
  "sunken",
  "inverse",
  "backdrop",
  "hover",
  "active",
  "selected",
  "text",
  "muted",
  "subtle",
  "disabled",
  "on-inverse",
  "line",
  "line-hover",
  "line-strong",
  "line-control",
  "line-control-hover",
  "focus",
  "neutral",
  "neutral-hover",
  "neutral-active",
  "on-neutral",
  "neutral-soft",
  "on-neutral-soft",
  "neutral-line",
  "accent",
  "accent-hover",
  "accent-active",
  "on-accent",
  "accent-soft",
  "on-accent-soft",
  "accent-line",
  "info",
  "info-hover",
  "info-active",
  "on-info",
  "info-soft",
  "on-info-soft",
  "info-line",
  "positive",
  "positive-hover",
  "positive-active",
  "on-positive",
  "positive-soft",
  "on-positive-soft",
  "positive-line",
  "warning",
  "warning-hover",
  "warning-active",
  "on-warning",
  "warning-soft",
  "on-warning-soft",
  "warning-line",
  "critical",
  "critical-hover",
  "critical-active",
  "on-critical",
  "critical-soft",
  "on-critical-soft",
  "critical-line",
] as const;

export const uiTextSizes = [
  "xs",
  "sm",
  "md",
  "lg",
  "xl",
  "control",
  "control-sm",
  "control-md",
  "control-lg",
] as const;

export const uiFonts = ["sans", "mono"] as const;

export const uiFontWeights = ["normal", "medium", "strong"] as const;

// Every name that works with a sizing or spacing utility, whichever utility it was registered for.
export const uiSpacing = [
  "control",
  "control-sm",
  "control-md",
  "control-lg",
  "control-floating",
  "control-floating-sm",
  "control-floating-md",
  "control-floating-lg",
  "item",
  "item-sm",
  "item-md",
  "item-lg",
  "sheet",
  "icon",
  "icon-sm",
  "icon-md",
  "icon-lg",
  "tile",
  "gutter",
  "field",
  "popup",
  "modal",
  "hit",
  "hit-min",
] as const;

export const uiRadii = ["control", "surface", "popup", "pill"] as const;

export const uiShadows = ["popup", "modal"] as const;

export const uiDurations = ["fast", "normal", "slow"] as const;

export const uiEasings = ["out", "in", "in-out"] as const;
