import type { Component } from "svelte";
import type { OptionGroup, OptionItem } from "../collection/types.js";
import { nameOf, parts, stage, type Surroundings } from "../testing/stage.fixture.js";
import RadioGroup from "./radio-group.svelte";
import type { RadioGroupProps } from "./types.js";

/** What the tests give as options: strings, options with more to say, and groups of them. */
export type Entry = string | OptionItem | OptionGroup<string | OptionItem>;
export type GroupProps = RadioGroupProps<Entry>;

// The component is generic over its options, which a component type cannot say.
export const Group = RadioGroup as unknown as Component<GroupProps>;

export const sizes = ["Small", "Medium", "Large"];

/** Renders one RadioGroup per entry, each labelled "Size" with three options. */
export async function radioGroups(
  instances: Partial<GroupProps>[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const props = instances.map((instance) => ({ label: "Size", options: sizes, ...instance }));
  const { container } = await stage(Group, props, surroundings);
  return parts(container, "radio-group");
}

/** The native radios of a rendered group, in order. */
export function radiosOf(root: ParentNode): HTMLInputElement[] {
  return parts(root, "radio-group.input") as HTMLInputElement[];
}

export function checkedOf(root: ParentNode): boolean[] {
  return radiosOf(root).map((radio) => radio.checked);
}

/** The radio of the option with this label. Throws when there is none. */
export function radioOf(root: ParentNode, label: string): HTMLInputElement {
  const found = radiosOf(root).find((radio) => nameOf(radio) === label);
  if (!found) throw new Error(`no option "${label}"`);
  return found;
}

/** What the bound fixture's page holds, as JSON. */
export function shown(container: ParentNode): string | undefined {
  return container.querySelector('[data-test="value"]')?.textContent;
}

/** What the bound fixture exports, which the type-aware lint cannot see on a component. */
export function exports(screen: { component: unknown }): {
  set: (next: string | null | undefined) => void;
} {
  return screen.component as ReturnType<typeof exports>;
}
