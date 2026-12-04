import { on } from "svelte/events";
import { commitsWithEnter } from "../field/text-entry.svelte.js";
import type { SegmentKind } from "../formatting/segments.js";
import { isCoarse } from "../presentation/viewport.svelte.js";
import type { SegmentedEntry } from "./segmented-entry.svelte.js";
import { segmentName } from "./typing.js";

// What the browser tells a group of segments, turned into what the entry does. A segment is
// an editable element, for the on-screen keyboard and the clipboard, and nothing the browser
// would write into it is let in: every insertion is refused here and made by the entry.

type Edit = (entry: SegmentedEntry, kind: SegmentKind) => void;

const moves: Partial<Record<string, -1 | 1>> = { ArrowLeft: -1, ArrowRight: 1 };

const edits: Partial<Record<string, Edit>> = {
  ArrowUp: (entry, kind) => {
    entry.step(kind, 1);
  },
  ArrowDown: (entry, kind) => {
    entry.step(kind, -1);
  },
  PageUp: (entry, kind) => {
    entry.step(kind, 1, true);
  },
  PageDown: (entry, kind) => {
    entry.step(kind, -1, true);
  },
  Home: (entry, kind) => {
    entry.edge(kind, "min");
  },
  End: (entry, kind) => {
    entry.edge(kind, "max");
  },
  Backspace: (entry, kind) => {
    entry.erase(kind);
  },
  Delete: (entry, kind) => {
    entry.empty(kind);
  },
};

function kindOf(entry: SegmentedEntry, event: Event): SegmentKind | undefined {
  if (!(event.target instanceof HTMLElement)) return undefined;
  const name = event.target.closest<HTMLElement>("[data-segment]")?.dataset.segment;
  return entry.kinds.find((kind) => segmentName(kind) === name);
}

function key(entry: SegmentedEntry, node: HTMLElement, event: KeyboardEvent): void {
  const kind = kindOf(entry, event);
  const chord = event.altKey || event.ctrlKey || event.metaKey;
  if (kind === undefined || event.defaultPrevented || chord) return;
  const move = moves[event.key];
  const edit = edits[event.key];
  if (move !== undefined) {
    event.preventDefault();
    const rtl = getComputedStyle(node).direction === "rtl";
    entry.move(kind, move === (rtl ? -1 : 1) ? 1 : -1);
  } else if (edit) {
    event.preventDefault();
    edit(entry, kind);
  } else if (commitsWithEnter(event)) {
    event.preventDefault();
    entry.enter(kind);
  }
}

// An on-screen keyboard has no key events to go by: what it types and deletes comes here.
function input(entry: SegmentedEntry, event: InputEvent): void {
  const kind = kindOf(entry, event);
  const type = event.inputType;
  // What an input method composes cannot be refused. It is read when the composition ends.
  if (kind === undefined || !event.cancelable || event.isComposing || type.includes("Composition"))
    return;
  event.preventDefault();
  if (type === "deleteContentForward") entry.empty(kind);
  else if (type.startsWith("delete")) entry.erase(kind);
  else if (type === "insertText" && event.data !== null) entry.type(kind, event.data);
}

function copy(entry: SegmentedEntry, event: ClipboardEvent): void {
  event.clipboardData?.setData("text/plain", entry.text);
  event.preventDefault();
}

// Puts back what the segments show, after the browser wrote into one of them.
function restore(entry: SegmentedEntry): void {
  for (const item of entry.items) {
    if (item.kind === "literal") continue;
    const segment = entry.segment(item.kind);
    if (segment && segment.textContent !== item.text) segment.textContent = item.text;
  }
}

/** Listens on the element that holds an entry's segments. Returns what stops it. */
export function listen(node: HTMLElement, entry: SegmentedEntry): () => void {
  const stops = [
    on(node, "keydown", (event) => {
      key(entry, node, event);
    }),
    on(node, "beforeinput", (event) => {
      input(entry, event);
    }),
    on(node, "compositionend", (event) => {
      const kind = kindOf(entry, event);
      if (kind !== undefined) entry.type(kind, event.data);
      restore(entry);
    }),
    // Whatever got in all the same is taken out again.
    on(node, "input", (event) => {
      if (!(event instanceof InputEvent && event.isComposing)) restore(entry);
    }),
    on(node, "paste", (event) => {
      event.preventDefault();
      entry.paste(event.clipboardData?.getData("text/plain") ?? "");
    }),
    on(node, "copy", (event) => {
      copy(entry, event);
    }),
    on(node, "cut", (event) => {
      copy(entry, event);
    }),
    on(node, "focusin", (event) => {
      const kind = kindOf(entry, event);
      // A press beside the segments, or on the label, lands on the group.
      if (event.target === node) entry.focus();
      else if (kind !== undefined) entry.seen(kind);
    }),
    on(node, "focusout", (event) => {
      const kind = kindOf(entry, event);
      if (kind !== undefined) entry.leave(kind);
    }),
    // A numeric on-screen keyboard has no letters for the day period: a tap switches it.
    on(node, "click", (event) => {
      const kind = kindOf(entry, event);
      if (kind !== undefined && entry.toggles(kind) && isCoarse()) entry.step(kind, 1);
    }),
  ];
  return () => {
    for (const stop of stops) stop();
  };
}
