import { untrack } from "svelte";
import type { Key } from "../types.js";

// The tabs one run through the children of a `Tabs` has met, in the order it met them.

/** A tab as its `Tabs` knows it. The getters read the tab's props where they are asked. */
export interface TabEntry {
  readonly value: Key;
  readonly disabled: boolean;
}

export interface Roster {
  readonly entries: readonly TabEntry[];
  /** Adds a tab. Returns what takes it out again. */
  add: (entry: TabEntry) => () => void;
  /** Whether no tab before this one has its value. Of two with one value the first wins. */
  leads: (entry: TabEntry) => boolean;
  /** Puts the tabs in the order `place` says, which is where each stands in the page. */
  arrange: (place: (entry: TabEntry) => number) => void;
}

/** Tabs are told apart by their value as text: an id is made of it. */
export const keyOf: (value: Key) => string = String;

export function createRoster(): Roster {
  let entries = $state.raw<TabEntry[]>([]);
  return {
    get entries() {
      return entries;
    },
    add(entry) {
      entries = [...untrack(() => entries), entry];
      return () => {
        entries = untrack(() => entries).filter((other) => other !== entry);
      };
    },
    leads(entry) {
      const key = keyOf(entry.value);
      return entries.find((other) => keyOf(other.value) === key) === entry;
    },
    arrange(place) {
      const now = untrack(() => entries);
      const sorted = now.toSorted((a, b) => place(a) - place(b));
      if (sorted.some((entry, index) => entry !== now[index])) entries = sorted;
    },
  };
}
