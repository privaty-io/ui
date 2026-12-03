import { part, parts, stage, type Surroundings } from "../testing/stage.fixture.js";
import Switch from "./switch.svelte";
import type { SwitchProps } from "./types.js";

/** Renders one Switch per entry, each labelled "Notify" unless it says otherwise. */
export async function switches(
  instances: Partial<SwitchProps>[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const props = instances.map((instance) => ({ label: "Notify", ...instance }));
  const { container } = await stage(Switch, props, surroundings);
  return parts(container, "switch");
}

/** The native checkbox, with the role of a switch, of a rendered Switch. */
export function inputOf(root: ParentNode): HTMLInputElement {
  return part(root, "switch.input") as HTMLInputElement;
}

export function trackOf(root: ParentNode): HTMLElement {
  return part(root, "switch.track");
}

export function thumbOf(root: ParentNode): HTMLElement {
  return part(root, "switch.thumb");
}

/** What the bound fixture's page holds. */
export function shown(container: ParentNode): string | undefined {
  return container.querySelector('[data-test="checked"]')?.textContent;
}

/** What the bound fixture exports, which the type-aware lint cannot see on a component. */
export function exports(screen: { component: unknown }): {
  set: (next: boolean | undefined) => void;
} {
  return screen.component as ReturnType<typeof exports>;
}
