import { focusQuietly, tabStopBeside } from "../focus-scope/focus.js";
import { tabStopsIn } from "../internal/focusable.js";
import type { Overlay } from "../layers/overlay.svelte.js";
import type { ListState } from "./list-state.svelte.js";
import type { CollectionItem } from "./options.js";
import { typesCharacter } from "./typeahead.js";
import type { OptionItem, OptionValue } from "./types.js";

// The keys of a chooser with a popup list. They are the same wherever the keyboard is: on the
// trigger, in the search field, or on the list itself in a sheet.

/** Where the keyboard is while the list is open. */
export type KeyboardPlace = "trigger" | "search" | "list";

/** What the keys work on: the parts of a `Chooser`, as they stand when a key comes. */
export interface KeyTarget<V extends OptionValue, O extends OptionItem<OptionValue>> {
  list: ListState<V, O>;
  overlay: Overlay;
  search: HTMLInputElement | null;
  searchable: boolean;
  /** Whether a footer is rendered: `Tab` then goes into it. */
  footer: boolean;
  /** Several can be chosen: what is chosen is already the value, and nothing is on the way out. */
  multiple: boolean;
  choose: (item: CollectionItem<V, O>) => void;
  /** `Backspace` or `Delete` while the list is closed, with the key. */
  erase: (key: string) => void;
  setQuery: (query: string) => void;
  /** Opens the list for a key. `entering` runs once the highlight is on the chosen option. */
  openWith: (event: KeyboardEvent, entering: (() => void) | null) => void;
}

/** A key on the trigger while the list is closed. */
export function closedKey<V extends OptionValue, O extends OptionItem<OptionValue>>(
  target: KeyTarget<V, O>,
  event: KeyboardEvent,
): void {
  if (event.ctrlKey || event.metaKey) return;
  const { list } = target;
  const { key } = event;
  const starts: Record<string, (() => void) | null | undefined> = {
    Enter: null,
    " ": null,
    ArrowDown: null,
    ArrowUp: () => {
      list.first();
    },
    Home: () => {
      list.first();
    },
    End: () => {
      list.last();
    },
  };
  const start = starts[key];
  if (start !== undefined && (!event.altKey || key === "ArrowDown")) {
    target.openWith(event, start);
  } else if (key === "Backspace" || key === "Delete") {
    target.erase(key);
  } else if (typesCharacter(event)) {
    // What is typed goes to the search field where there is one, and jumps ahead otherwise.
    const typed = target.searchable
      ? () => {
          target.setQuery(key);
        }
      : () => list.type(key);
    target.openWith(event, typed);
  }
}

function chooseActive<V extends OptionValue, O extends OptionItem<OptionValue>>(
  target: KeyTarget<V, O>,
): void {
  const { item } = target.list;
  if (item && !item.disabled) target.choose(item);
}

// Tab on the way out chooses the active row, as a native select does, and moves focus on. In
// a search field only a row the user went to: one that is active because the list narrowed
// was never looked at. With a footer, Tab goes into that first.
function tabAway<V extends OptionValue, O extends OptionItem<OptionValue>>(
  target: KeyTarget<V, O>,
  event: KeyboardEvent,
  on: "trigger" | "search",
): void {
  const { surface, trigger } = target.overlay;
  if (!surface || !trigger || event.altKey || event.ctrlKey || event.metaKey) return;
  const inFooter = target.footer
    ? tabStopsIn(surface).filter((stop) => stop !== target.search)
    : [];
  const first = inFooter.at(0);
  if (!event.shiftKey && first) {
    // From the search field the browser goes there by itself.
    if (on === "search") return;
    event.preventDefault();
    focusQuietly(first);
    return;
  }
  const { item, moved } = target.list;
  const chooses = !target.multiple && (on === "trigger" || moved);
  if (item && !item.disabled && chooses) target.choose(item);
  target.overlay.request(false, "focus-out");
  if (on === "trigger") return;
  // Focus is inside what has closed: it goes on from the trigger's place in the page.
  event.preventDefault();
  focusQuietly(tabStopBeside(trigger, surface, event.shiftKey) ?? trigger);
}

/** A key while the list is open, where the keyboard is `on`. */
export function openKey<V extends OptionValue, O extends OptionItem<OptionValue>>(
  target: KeyTarget<V, O>,
  event: KeyboardEvent,
  on: KeyboardPlace,
): void {
  const { list } = target;
  if (event.key === "Tab") {
    // A sheet keeps Tab inside, and it never chooses there.
    if (on !== "list" && !target.overlay.modal) tabAway(target, event, on);
  } else if (event.key === "ArrowUp" && event.altKey) {
    event.preventDefault();
    if (target.multiple) target.overlay.request(false, "trigger");
    else chooseActive(target);
  } else if (list.move(event, on !== "search")) {
    // Moved.
  } else if (event.key === "Enter") {
    // Never the form's: in a text field Enter would submit it.
    event.preventDefault();
    chooseActive(target);
  } else if (on === "search") {
    // Everything else is typed.
  } else if (event.key === " " && !list.typing) {
    event.preventDefault();
    chooseActive(target);
  } else if (typesCharacter(event)) {
    event.preventDefault();
    list.type(event.key);
  }
}
