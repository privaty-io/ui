import { part, parts, stage, type Surroundings } from "../testing/stage.fixture.js";
import Checkbox from "./checkbox.svelte";
import type { CheckboxProps } from "./types.js";

/** Renders one Checkbox per entry, each labelled "Agree" unless it says otherwise. */
export async function checkboxes(
  instances: Partial<CheckboxProps>[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const props = instances.map((instance) => ({ label: "Agree", ...instance }));
  const { container } = await stage(Checkbox, props, surroundings);
  return parts(container, "checkbox");
}

/** The native checkbox of a rendered Checkbox. */
export function inputOf(root: ParentNode): HTMLInputElement {
  return part(root, "checkbox.input") as HTMLInputElement;
}

/** The box that is drawn for it. */
export function boxOf(root: ParentNode): HTMLElement {
  return part(root, "checkbox.box");
}

/** What the bound fixture's page holds: `shown(container, "checked")`. */
export function shown(container: ParentNode, name: "checked" | "mixed"): string | undefined {
  return container.querySelector(`[data-test="${name}"]`)?.textContent;
}

/** What the bound fixture exports, which the type-aware lint cannot see on a component. */
export function exports(screen: { component: unknown }): {
  set: (next: boolean | undefined) => void;
  setMixed: (next: boolean) => void;
} {
  return screen.component as ReturnType<typeof exports>;
}
