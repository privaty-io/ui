import type { Component } from "svelte";
import type { OptionGroup, OptionItem } from "../collection/types.js";
import { nameOf, parts, stage, type Surroundings } from "../testing/stage.fixture.js";
import CheckboxGroup from "./checkbox-group.svelte";
import type { CheckboxGroupProps } from "./types.js";

/** What the tests give as options: strings, options with more to say, and groups of them. */
export type Entry = string | OptionItem | OptionGroup<string | OptionItem>;
export type GroupProps = CheckboxGroupProps<Entry>;

// The component is generic over its options, which a component type cannot say.
export const Group = CheckboxGroup as unknown as Component<GroupProps>;

export const toppings = ["Ham", "Olives", "Onion"];

/** Renders one CheckboxGroup per entry, each labelled "Toppings" with three options. */
export async function checkboxGroups(
  instances: Partial<GroupProps>[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const props = instances.map((instance) => ({
    label: "Toppings",
    options: toppings,
    ...instance,
  }));
  const { container } = await stage(Group, props, surroundings);
  return parts(container, "checkbox-group");
}

/** The native checkboxes of a rendered group, in order. */
export function boxesOf(root: ParentNode): HTMLInputElement[] {
  return parts(root, "checkbox-group.input") as HTMLInputElement[];
}

export function checkedOf(root: ParentNode): boolean[] {
  return boxesOf(root).map((box) => box.checked);
}

/** The checkbox of the option with this label. Throws when there is none. */
export function boxOf(root: ParentNode, label: string): HTMLInputElement {
  const found = boxesOf(root).find((box) => nameOf(box) === label);
  if (!found) throw new Error(`no option "${label}"`);
  return found;
}

/** What the bound fixture's page holds, as JSON. */
export function shown(container: ParentNode): string | undefined {
  return container.querySelector('[data-test="value"]')?.textContent;
}

/** What the bound fixture exports, which the type-aware lint cannot see on a component. */
export function exports(screen: { component: unknown }): {
  set: (next: string[] | undefined) => void;
} {
  return screen.component as ReturnType<typeof exports>;
}
