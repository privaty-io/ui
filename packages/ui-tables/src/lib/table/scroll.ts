// The sideways position of a table.

const HEADERS = ":scope > thead > tr:last-child > *";

function stuck(header: HTMLElement): boolean {
  return getComputedStyle(header).position === "sticky";
}

/**
 * Scrolls a table sideways so that a column stands first among those that scroll: at the far
 * side of what is pinned to the start. Whether the table has such a column.
 */
export function revealColumn(
  scroller: HTMLElement,
  table: HTMLTableElement,
  field: string,
  behavior: ScrollBehavior = "instant",
): boolean {
  const headers = [...table.querySelectorAll<HTMLElement>(HEADERS)];
  const header = headers.find((candidate) => candidate.dataset.column === field);
  if (!header) return false;
  // A pinned column is in view wherever the table stands.
  if (stuck(header)) return true;
  // The toggles stand at the start as a pinned column does.
  const pinned = headers.filter(
    (other) => (other.dataset.pin === "start" || other.dataset.side === "toggle") && stuck(other),
  );
  const edges = pinned.map((other) => other.getBoundingClientRect());
  const box = header.getBoundingClientRect();
  const view = scroller.getBoundingClientRect();
  // Places are measured, and the scroll is relative to them: where a stuck cell stands in the
  // scroller's own coordinates differs between browsers.
  if (getComputedStyle(scroller).direction === "rtl") {
    const edge = Math.min(view.right - scroller.clientLeft, ...edges.map((rect) => rect.left));
    scroller.scrollBy({ left: box.right - edge, behavior });
  } else {
    const edge = Math.max(view.left + scroller.clientLeft, ...edges.map((rect) => rect.right));
    scroller.scrollBy({ left: box.left - edge, behavior });
  }
  return true;
}

export interface Anchor {
  /** Once more, for a layout that has changed since: rows that came, a font that arrived. */
  again: () => void;
  stop: () => void;
}

const INPUT = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

/**
 * Holds a table at a column from its first moment on, and lets go as soon as the user does
 * anything to the scroller: where the table stands is theirs from then on. Scroll events
 * cannot say that, since the hold makes them too.
 */
export function startAt(scroller: HTMLElement, table: HTMLTableElement, field: string): Anchor {
  let holds = true;
  const release = (): void => {
    holds = false;
  };
  const again = (): void => {
    if (holds) revealColumn(scroller, table, field);
  };
  for (const type of INPUT) scroller.addEventListener(type, release, { passive: true });
  again();
  void document.fonts.ready.then(again);
  return {
    again,
    stop() {
      holds = false;
      for (const type of INPUT) scroller.removeEventListener(type, release);
    },
  };
}
