import type { FormController } from "./controller.js";
import type { FormCore } from "./core.svelte.js";

// Where a controller keeps its state: its element, its gates, the settings of the form that
// renders it. It is kept off the class. A member typed by what the submit resolves to would
// make a `FormController<Values, void>` no `FormController<Values>`, which is what a project
// writes for a prop.
const cores = new WeakMap<object, unknown>();

export function keepCore(controller: object, core: unknown): void {
  cores.set(controller, core);
}

/** The state of a controller, for the components of this package. No part of its surface. */
export function coreOf<Values, Result>(
  controller: FormController<Values, Result>,
): FormCore<Values, Result> {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the controller's constructor put it there, with these types
  return cores.get(controller) as FormCore<Values, Result>;
}
