import { flushSync } from "svelte";
import type { ListState } from "../collection/list-state.svelte.js";
import type { CollectionItem } from "../collection/options.js";
import type { OptionItem, OptionValue } from "../collection/types.js";
import { commitsWithEnter } from "../field/text-entry.svelte.js";

// The keys of a combobox. Focus is in a text field throughout, so the keys that move a text
// cursor stay the field's, and there is no typing ahead: what is typed is the filter.

/** How the list opens: for a press, for an arrow key, or for what was typed. */
export type Opening = "press" | "down" | "up" | "typed";

/** What the keys work on: the parts of a `Combo`, as they stand when a key comes. */
export interface KeyTarget<V extends OptionValue, O extends OptionItem<OptionValue>> {
  list: ListState<V, O>;
  open: boolean;
  /** The list opens as a sheet, which has the field that is typed into. */
  compact: boolean;
  openWith: (how: Opening) => void;
  close: (reason: "trigger" | "select") => void;
  choose: (item: CollectionItem<V, O>) => void;
  settle: () => void;
}

const cursorKeys = new Set(["ArrowLeft", "ArrowRight", "Home", "End"]);

/** A key in a field while the list is open under it: the box's, or the sheet's own. */
export function openKey<V extends OptionValue, O extends OptionItem<OptionValue>>(
  target: KeyTarget<V, O>,
  event: KeyboardEvent,
): void {
  const { list } = target;
  if (event.key === "ArrowUp" && event.altKey) {
    event.preventDefault();
    target.close("trigger");
    return;
  }
  if (list.move(event, false)) return;
  if (commitsWithEnter(event)) {
    // Never the form's: the key chose, or settled what was typed.
    event.preventDefault();
    const { item } = list;
    if (item && !item.disabled) {
      target.choose(item);
    } else {
      target.settle();
      target.close("select");
    }
  } else if (cursorKeys.has(event.key)) {
    // The cursor is what moves now, and a screen reader reads the characters, not a row.
    list.activate(-1);
  }
}

/** A key in the field of the box. */
export function fieldKey<V extends OptionValue, O extends OptionItem<OptionValue>>(
  target: KeyTarget<V, O>,
  event: KeyboardEvent,
): void {
  if (event.isComposing || event.ctrlKey || event.metaKey) return;
  if (target.open) {
    openKey(target, event);
    return;
  }
  const { key } = event;
  if (key === "ArrowDown" || (key === "ArrowUp" && !event.altKey)) {
    event.preventDefault();
    target.openWith(key === "ArrowUp" ? "up" : "down");
  } else if (!commitsWithEnter(event)) {
    // Everything else is the text field's.
  } else if (target.compact) {
    // The field takes no text here: Enter goes to where it is typed.
    event.preventDefault();
    target.openWith("press");
  } else {
    // Not used up: a form around the field still submits, with what was settled. The form
    // reads its values as this key goes on, and Firefox does before the page has caught up.
    target.settle();
    flushSync();
  }
}
