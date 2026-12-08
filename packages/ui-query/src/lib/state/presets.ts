import { validateQuery, type AnyWhereInput, type QueryMetadata } from "@privaty/query";
import { warn } from "../internal/warn.js";
import { isBareAnd, textOf } from "./list.js";
import type { AnyQueryPreset } from "./types.js";

// A preset's state is part of the filter and nowhere else: the fragment it declares for that
// state is in the filter's list, or it is not. This reads the presets of a state once, into
// what each contributes, and tells a state from a set of the texts a filter holds.

export type PresetState = boolean | string;

export interface Fragment {
  node: AnyWhereInput;
  text: string;
}

export interface PresetPlan {
  key: string;
  /** The states that have a fragment, in the order they are looked for. */
  fragments: readonly (readonly [PresetState, Fragment])[];
  /** Every state the preset can be in. */
  states: readonly PresetState[];
  /** The state a view starts in. */
  initial: PresetState;
  /** The state while the filter holds none of the fragments. */
  rest: PresetState;
}

interface Declared {
  state: PresetState;
  where: AnyWhereInput | undefined;
}

function declared(preset: AnyQueryPreset): Declared[] {
  if (preset.type === "select") {
    return preset.options.map((option) => ({ state: option.value, where: option.where }));
  }
  return [
    { state: true, where: preset.on },
    { state: false, where: preset.off },
  ];
}

// A fragment that could not be told from the filter's own list, or that the definition
// refuses, contributes nothing.
function usable(definition: QueryMetadata, key: string, where: AnyWhereInput): boolean {
  if (isBareAnd(where)) {
    warn(
      "createQueryState",
      `a fragment of the preset "${key}" is a bare "and" list, which cannot be told from the filter's own. Write its conditions as one node with several fields.`,
    );
    return false;
  }
  const valid = validateQuery(definition, { where }).valid;
  if (!valid) warn("createQueryState", `the definition refuses a fragment of the preset "${key}".`);
  return valid;
}

function restOf(preset: AnyQueryPreset, free: readonly PresetState[], initial: PresetState) {
  if (preset.type !== "select") return free.includes(false) ? false : free.at(0) === true;
  if (free.length !== 1) {
    warn(
      "createQueryState",
      `the select preset "${preset.key}" needs exactly one option without a fragment, to show while the filter holds none of the others.`,
    );
  }
  return free.includes(initial) ? initial : (free.at(0) ?? initial);
}

function planOf(definition: QueryMetadata, preset: AnyQueryPreset): PresetPlan | undefined {
  const all = declared(preset);
  const first = all.at(0);
  if (first === undefined) {
    warn("createQueryState", `the select preset "${preset.key}" has no options.`);
    return undefined;
  }
  const fragments = all.flatMap(({ state, where }): [PresetState, Fragment][] =>
    where !== undefined && usable(definition, preset.key, where)
      ? [[state, { node: where, text: textOf(where) }]]
      : [],
  );
  const held = new Set(fragments.map(([state]) => state));
  const states = all.map(({ state }) => state);
  const start = preset.type === "select" ? first.state : false;
  const initial =
    preset.initial !== undefined && states.includes(preset.initial) ? preset.initial : start;
  const free = states.filter((state) => !held.has(state));
  return { key: preset.key, fragments, states, initial, rest: restOf(preset, free, initial) };
}

/** What each preset contributes. Says what is wrong with one, in development. */
export function planPresets(
  definition: QueryMetadata,
  presets: readonly AnyQueryPreset[],
): PresetPlan[] {
  const plans = presets.flatMap((preset) => planOf(definition, preset) ?? []);
  const texts = plans.flatMap((plan) => plan.fragments.map(([, fragment]) => fragment.text));
  if (new Set(texts).size < texts.length) {
    warn(
      "createQueryState",
      "two fragments of the presets are equal, and cannot be told apart in a filter.",
    );
  }
  if (new Set(plans.map((plan) => plan.key)).size < plans.length) {
    warn("createQueryState", "two presets have the same key.");
  }
  return plans;
}

/** The fragment a preset contributes in a state. */
export function fragmentOf(plan: PresetPlan, state: PresetState): Fragment | undefined {
  return plan.fragments.find(([held]) => held === state)?.[1];
}

/** The state of a preset in a filter that holds the nodes with these texts. */
export function stateOf(plan: PresetPlan, present: ReadonlySet<string>): PresetState {
  const found = plan.fragments.find(([, fragment]) => present.has(fragment.text));
  return found === undefined ? plan.rest : found[0];
}
