import type { Sizes } from "./measure.js";

// What takes the focus in a table may stand behind its header, its summary or a pinned
// column: in view to a browser, and not to anyone. The scroller's scroll padding sees to it in
// Chromium and Firefox. WebKit scrolls for a focus without it, so the table does it itself.

/** How far to scroll along one axis so that `from`..`to` is clear between `low` and `high`. */
function shift(from: number, to: number, low: number, high: number): number {
  // What is longer than the room starts at its start.
  if (from < low || to - from > high - low) return from - low;
  return to > high ? to - high : 0;
}

function sticks(element: Element): boolean {
  return getComputedStyle(element).position === "sticky";
}

/**
 * Whether what took the focus stays in view sideways wherever the table stands: it is in a
 * cell that sticks, or in a box that does inside a cell that spans the table.
 */
function stays(target: HTMLElement, cell: Element): boolean {
  let node: Element | null = target;
  while (node) {
    if (sticks(node)) return true;
    if (node === cell) return false;
    node = node.parentElement;
  }
  return false;
}

/**
 * The room the actions of a row that is edited take at the end, where they stay though the
 * actions of the other rows scroll: in a narrow container.
 */
function ownEnd(cell: Element): number {
  const row = cell.parentElement;
  if (row?.matches("tr[data-editing]") !== true) return 0;
  const actions = row.querySelector(":scope > [data-side='actions']");
  return actions && sticks(actions) ? actions.getBoundingClientRect().width : 0;
}

interface Standing {
  /** The table stays where it was last seen: a scroll that comes of a focus is taken back. */
  stay: () => void;
  /** The table was moved on purpose, and is seen where it stands now. */
  moved: () => void;
  stop: () => void;
}

/**
 * Where a table stands sideways. A browser scrolls for a focus before or after it says so,
 * and the scroll is heard of a frame later: it is taken back there, before anything is drawn.
 */
function watchStanding(scroller: HTMLElement): Standing {
  let seen = scroller.scrollLeft;
  let wanted: number | undefined;
  const settle = (): void => {
    if (wanted !== undefined && scroller.scrollLeft !== wanted) scroller.scrollLeft = wanted;
  };
  const note = (): void => {
    if (wanted === undefined) seen = scroller.scrollLeft;
    else settle();
  };
  const moved = (): void => {
    wanted = undefined;
    seen = scroller.scrollLeft;
  };
  scroller.addEventListener("scroll", note, { passive: true });
  return {
    stay() {
      wanted = seen;
      settle();
      // Two frames: one for the browser's scroll to be heard of, one for the way back.
      requestAnimationFrame(() => {
        requestAnimationFrame(moved);
      });
    },
    moved,
    stop() {
      scroller.removeEventListener("scroll", note);
    },
  };
}

export function keepFocusClear(
  scroller: HTMLElement,
  table: HTMLTableElement,
  sizes: () => Sizes,
): () => void {
  const standing = watchStanding(scroller);
  const reveal = (event: FocusEvent): void => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const cell = target.closest("td, th");
    const section = cell?.closest("thead, tbody, tfoot");
    if (!cell || section?.parentElement !== table) return;
    const { head, foot, start } = sizes();
    const end = Math.max(sizes().end, ownEnd(cell));
    const view = scroller.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    const top = view.top + scroller.clientTop;
    const left = view.left + scroller.clientLeft;
    const rtl = getComputedStyle(scroller).direction === "rtl";
    // What stays in view needs no scroll sideways, and gets one: Chromium and WebKit scroll
    // for where it would stand if it did not stick, and for a box under the scroll padding.
    const held = stays(target, cell);
    if (held) standing.stay();
    scroller.scrollBy({
      // The header and the summary are in view wherever the rows are.
      top:
        section.tagName === "TBODY"
          ? shift(box.top, box.bottom, top + head, top + scroller.clientHeight - foot)
          : 0,
      left: held
        ? 0
        : shift(
            box.left,
            box.right,
            left + (rtl ? end : start),
            left + scroller.clientWidth - (rtl ? start : end),
          ),
      behavior: "instant",
    });
    if (!held) standing.moved();
  };
  scroller.addEventListener("focusin", reveal);
  return () => {
    scroller.removeEventListener("focusin", reveal);
    standing.stop();
  };
}
