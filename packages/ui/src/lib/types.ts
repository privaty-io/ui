import type { Component } from "svelte";
import type { ClassValue } from "svelte/elements";

// The shared vocabulary: a component that has one of these concepts uses exactly this type.

export type Size = "sm" | "md" | "lg";
export type Tone = "neutral" | "accent" | "info" | "positive" | "warning" | "critical";
export type Orientation = "horizontal" | "vertical";
/** The values of the `data-ui-density` attribute. */
export type Density = "comfortable" | "compact";

export type Side = "top" | "right" | "bottom" | "left";
export type Alignment = "start" | "end";
export type Placement = Side | `${Side}-${Alignment}`;

export type Presentation = "auto" | "popover" | "sheet";
export type LabelPlacement = "top" | "start" | "end" | "floating" | "hidden";

/** Identifies one item of a set: a tab, an accordion item, a tree node, a row. */
export type Key = string | number;

/** Which heading element a component's title renders as. */
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type HourCycle = 12 | 24;
export type TimeGranularity = "minute" | "second";

/** Any Svelte component that renders one icon and accepts `class`. */
export type IconSource = Component<{ class?: ClassValue | null }>;
