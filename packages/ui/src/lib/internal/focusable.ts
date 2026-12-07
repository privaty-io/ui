// What the keyboard can reach. The same list is written as a selector in the tile recipe, for its
// hover cue.

export const focusableSelector = [
  "a[href]",
  "button:not(:disabled)",
  "input:not(:disabled):not([type='hidden'])",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  "summary",
  "iframe",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]:not([contenteditable='false'])",
  "[tabindex]",
].join(",");

function isStop(element: HTMLElement): boolean {
  return element.tabIndex >= 0 && element.getClientRects().length > 0;
}

function isReachable(element: HTMLElement): boolean {
  return isStop(element) && !element.closest("[inert]");
}

/** The elements inside `root` that `Tab` stops at, in document order. */
export function tabStopsIn(root: ParentNode): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(focusableSelector)].filter((element) =>
    isReachable(element),
  );
}

/**
 * Whether a box holds something `Tab` stops at: what decides whether the box has to be a tab
 * stop itself. A part of the page that takes no input for the moment, under a modal, is asked
 * as if it did. Nothing in it can be reached then, and a box there would be a tab stop for as
 * long as the modal stands over it, and lose the focus it is given as the modal leaves.
 */
export function hasTabStop(root: ParentNode): boolean {
  return [...root.querySelectorAll<HTMLElement>(focusableSelector)].some((element) => {
    const held = element.closest("[inert]");
    const inside = held !== null && held !== root && root.contains(held);
    return isStop(element) && !inside;
  });
}

/** Whether `element` takes focus as it is, without a `tabindex` being added. */
export function isFocusable(element: HTMLElement): boolean {
  return element.matches(focusableSelector) && !element.matches(":disabled");
}

/**
 * Where focus should go when `element` is about to leave the page: the next stop after it, or
 * the one before it when it is the last.
 */
export function tabStopAround(element: HTMLElement): HTMLElement | undefined {
  const stops = tabStopsIn(document).filter((stop) => !element.contains(stop));
  const after = stops.find(
    (stop) => element.compareDocumentPosition(stop) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
  const before = stops.findLast(
    (stop) => element.compareDocumentPosition(stop) & Node.DOCUMENT_POSITION_PRECEDING,
  );
  return after ?? before;
}
