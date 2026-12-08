import { toConditions, type AnyWhereInput, type Condition } from "@privaty/query";
import { listOf, nodeOf, textOf } from "./list.js";
import { stateOf, type PresetPlan, type PresetState } from "./presets.js";
import { searchTextOf } from "./search.js";
import type { QueryStateEntry } from "./types.js";

/** One entry of the filter's list, and what it is to the state. */
export interface Slot {
  node: AnyWhereInput;
  text: string;
  kind: "preset" | "search" | "condition" | "custom";
  condition?: Condition;
}

/** A filter as the state shows it. Worked out from `where` alone, whoever wrote it. */
export interface Reading {
  /** The list, with a node that held several conditions as a slot for each. */
  slots: readonly Slot[];
  /** The chips, in order. */
  entries: readonly QueryStateEntry[];
  /** Where the slot of each chip stands. */
  places: readonly number[];
  searchText: string;
  presetState: Readonly<Record<string, PresetState>>;
  /** The same for two filters that hold the same entries, in whatever order. */
  key: string;
}

export interface Plan {
  presets: readonly PresetPlan[];
  /** The texts of every fragment of every preset. */
  fragments: ReadonlySet<string>;
  /** The fields of the quick search. None: there is no search. */
  searchFields: readonly string[];
}

function conditionSlots(node: AnyWhereInput, text: string): Slot[] {
  const conditions = toConditions(node) ?? [];
  if (conditions.length === 0) return [{ node, text, kind: "custom" }];
  return conditions.map((condition) => {
    const own = nodeOf(condition);
    return { node: own, text: textOf(own), kind: "condition", condition };
  });
}

function entryOf(slot: Slot): QueryStateEntry {
  return slot.condition === undefined
    ? { kind: "custom", where: slot.node }
    : { kind: "condition", condition: slot.condition };
}

/** Reads a filter into presets, the search, conditions and what is none of them. */
export function read(where: AnyWhereInput | undefined, plan: Plan): Reading {
  let search: string | undefined;
  const slots = listOf(where).flatMap((node): Slot[] => {
    const text = textOf(node);
    if (plan.fragments.has(text)) return [{ node, text, kind: "preset" }];
    // The first search alone is the search: a second one is an entry like any other group.
    const found = search === undefined ? searchTextOf(node, plan.searchFields) : undefined;
    if (found === undefined) return conditionSlots(node, text);
    search = found;
    return [{ node, text, kind: "search" }];
  });
  const places = slots.flatMap(({ kind }, index) =>
    kind === "condition" || kind === "custom" ? [index] : [],
  );
  const present = new Set(slots.map((slot) => slot.text));
  return {
    slots,
    entries: places.flatMap((place) => {
      const slot = slots.at(place);
      return slot === undefined ? [] : [entryOf(slot)];
    }),
    places,
    searchText: search ?? "",
    presetState: Object.fromEntries(
      plan.presets.map((preset) => [preset.key, stateOf(preset, present)]),
    ),
    key: slots
      .map((slot) => slot.text)
      .toSorted()
      .join("\n"),
  };
}

/** The list with a preset's fragment where the one it has now stands: else at the end. */
export function withFragment(
  slots: readonly Slot[],
  own: ReadonlySet<string>,
  next: AnyWhereInput | undefined,
): AnyWhereInput[] {
  const mine = (slot: Slot): boolean => slot.kind === "preset" && own.has(slot.text);
  const first = slots.findIndex((slot) => mine(slot));
  const nodes = slots.flatMap((slot, index) => {
    if (!mine(slot)) return [slot.node];
    return index === first && next !== undefined ? [next] : [];
  });
  if (first === -1 && next !== undefined) nodes.push(next);
  return nodes;
}

/** The list with a search in the place of the one there is: else at the end. None takes it out. */
export function withSearch(
  slots: readonly Slot[],
  search: AnyWhereInput | undefined,
): AnyWhereInput[] {
  const found = slots.findIndex((slot) => slot.kind === "search");
  const at = found === -1 ? slots.length : found;
  const node = search === undefined ? [] : [search];
  return slots.map((slot) => slot.node).toSpliced(at, found === -1 ? 0 : 1, ...node);
}
