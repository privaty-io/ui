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

export function keepFocusClear(
  scroller: HTMLElement,
  table: HTMLTableElement,
  sizes: () => Sizes,
): () => void {
  const reveal = (event: FocusEvent): void => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const cell = target.closest("td, th");
    const section = cell?.closest("thead, tbody, tfoot");
    if (!cell || section?.parentElement !== table) return;
    const { head, foot, start, end } = sizes();
    const view = scroller.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    const top = view.top + scroller.clientTop;
    const left = view.left + scroller.clientLeft;
    const rtl = getComputedStyle(scroller).direction === "rtl";
    scroller.scrollBy({
      // The header and the summary are in view wherever the rows are, and so is a pinned cell
      // sideways.
      top:
        section.tagName === "TBODY"
          ? shift(box.top, box.bottom, top + head, top + scroller.clientHeight - foot)
          : 0,
      left: sticks(cell)
        ? 0
        : shift(
            box.left,
            box.right,
            left + (rtl ? end : start),
            left + scroller.clientWidth - (rtl ? start : end),
          ),
      behavior: "instant",
    });
  };
  scroller.addEventListener("focusin", reveal);
  return () => {
    scroller.removeEventListener("focusin", reveal);
  };
}
