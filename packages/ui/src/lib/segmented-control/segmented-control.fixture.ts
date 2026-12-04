import type { Component } from "svelte";
import type { OptionGroup, OptionItem } from "../collection/types.js";
import { part, parts, stage, type Surroundings } from "../testing/stage.fixture.js";
import SegmentedControl from "./segmented-control.svelte";
import type { SegmentedControlProps } from "./types.js";

/** What the tests give as options: strings, options with more to say, and groups of them. */
export type Entry = string | OptionItem | OptionGroup<string | OptionItem>;
export type BarProps = SegmentedControlProps<Entry>;
export type Change = NonNullable<BarProps["onvaluechange"]>;

// The component is generic over its options, which a component type cannot say.
export const Bar = SegmentedControl as unknown as Component<BarProps>;

export const periods = ["Day", "Week", "Month"];

/** Renders one SegmentedControl per entry, each labelled "Period" with three options. */
export async function bars(
  instances: Partial<BarProps>[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const props = instances.map((instance) => ({ label: "Period", options: periods, ...instance }));
  const { container } = await stage(Bar, props, surroundings);
  return parts(container, "segmented-control");
}

export function segmentsOf(root: ParentNode): HTMLButtonElement[] {
  return parts(root, "segmented-control.segment") as HTMLButtonElement[];
}

/** The segment with this text. Throws when there is none. */
export function segmentOf(root: ParentNode, label: string): HTMLButtonElement {
  const found = segmentsOf(root).find((segment) => segment.textContent.trim() === label);
  if (!found) throw new Error(`no segment "${label}"`);
  return found;
}

/** The text of the segment that says it is chosen. */
export function chosenOf(root: ParentNode): string | null {
  const chosen = segmentsOf(root).find((segment) => segment.ariaChecked === "true");
  return chosen?.textContent.trim() ?? null;
}

/** The text of the segment focus is on. */
export function focused(): string | null {
  const active = document.activeElement;
  return active instanceof HTMLButtonElement ? active.textContent.trim() : null;
}

export function stops(root: ParentNode): number[] {
  return segmentsOf(root).map((segment) => segment.tabIndex);
}

/** How far the indicator stands from the chosen segment, in pixels; `null` while it is not shown. */
export function indicatorOff(root: ParentNode): number | null {
  const mark = part(root, "segmented-control.indicator");
  const chosen = segmentsOf(root).find((segment) => segment.ariaChecked === "true");
  if (!chosen || getComputedStyle(mark).display === "none") return null;
  const [a, b] = [chosen.getBoundingClientRect(), mark.getBoundingClientRect()];
  return Math.max(
    Math.abs(a.left - b.left),
    Math.abs(a.right - b.right),
    Math.abs(a.top - b.top),
    Math.abs(a.bottom - b.bottom),
  );
}
