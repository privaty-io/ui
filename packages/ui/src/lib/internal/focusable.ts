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

function isReachable(element: HTMLElement): boolean {
  return (
    element.tabIndex >= 0 && !element.closest("[inert]") && element.getClientRects().length > 0
  );
}

/** The elements inside `root` that `Tab` stops at, in document order. */
export function tabStopsIn(root: ParentNode): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(focusableSelector)].filter((element) =>
    isReachable(element),
  );
}

/** Whether `Tab` stops anywhere inside `root`. */
export function hasTabStop(root: ParentNode): boolean {
  return [...root.querySelectorAll<HTMLElement>(focusableSelector)].some((element) =>
    isReachable(element),
  );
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
