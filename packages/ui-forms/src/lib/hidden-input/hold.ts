import { DEV } from "esm-env";
import type { FormCore } from "../controller/core.svelte.js";
import { readAt, writeAt } from "../controller/values.js";

const warned = new Set<string>();
const plain = new Intl.NumberFormat("en-US", { useGrouping: false, maximumFractionDigits: 20 });

/** What the input holds: a number as core's `NumberInput` submits one, without an exponent. */
export function written(value: string | number): string {
  if (typeof value === "string") return value;
  if (!Number.isFinite(value)) return "";
  return value === 0 ? "0" : plain.format(value);
}

/**
 * Keeps a value of the form equal to what a `HiddenInput` carries. It is no field: the value is
 * also what a reset returns to, so nothing is dirty by it and a reset leaves it, and no gate
 * opens. The rules are asked again, so `valid` goes by what would be sent.
 */
export function hold<Values, Result>(
  core: FormCore<Values, Result>,
  path: string,
  value: string | number,
): void {
  if (Object.is(readAt(core.baseline, path), value) && Object.is(readAt(core.store, path), value)) {
    return;
  }
  writeAt(core.baseline, path, value);
  core.write(path, value);
  core.validator.edited();
}

/** In development: a constant the rules or the server refuse is a bug no user can fix. */
export function warnOfIssues<Values, Result>(core: FormCore<Values, Result>, path: string): void {
  if (!DEV) return;
  const found = core.backend.issues().find((issue) => issue.path === path);
  if (found === undefined || warned.has(`${core.id} ${path}`)) return;
  warned.add(`${core.id} ${path}`);
  console.warn(
    `[@privaty/ui-forms] HiddenInput: "${path}" was refused: ${found.message}. FormError shows it, and no user can change the value.`,
  );
}
