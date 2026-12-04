// The mark that stands behind the chosen one of a row of items and slides to the next: the
// indicator of a `SegmentedControl`, and the line under the selected tab.

// A computed padding is a length in pixels, or `auto`, which is none.
function pixels(length: string): number {
  return length.endsWith("px") ? Number(length.slice(0, -2)) : 0;
}

/**
 * Puts `mark` where `item` stands in the box they share, across and down, as the custom
 * properties its recipe places and sizes it by. It moves there with its transition only when
 * `moving`: otherwise the place changed under it (a new size, a font that arrived), and it is
 * simply there. Returns whether there is an item to stand at.
 */
export function placeIndicator(
  mark: HTMLElement,
  item: HTMLElement | undefined,
  moving: boolean,
): boolean {
  if (!item) return false;
  // Offsets and not rectangles: a box that is being scaled in (a popup) has other rectangles.
  const next = {
    "--ui-indicator-x": `${item.offsetLeft}px`,
    "--ui-indicator-y": `${item.offsetTop}px`,
    "--ui-indicator-width": `${item.offsetWidth}px`,
    "--ui-indicator-height": `${item.offsetHeight}px`,
  };
  const { style } = mark;
  const changed = Object.entries(next).filter(([name, to]) => style.getPropertyValue(name) !== to);
  if (changed.length === 0) return true;
  if (!moving) style.transition = "none";
  for (const [name, to] of changed) style.setProperty(name, to);
  if (!moving) {
    // Read, so that the place it has now is where a later move starts from.
    mark.getBoundingClientRect();
    style.transition = "";
  }
  return true;
}

type Axis = "horizontal" | "vertical";

/**
 * Whether the items of a row, or of a column, need more room than their box has. Asked of
 * where the items stand and not of `scrollWidth`: the hit area of an item reaches out of a
 * low box where the pointer is a finger, and would count as content that does not fit.
 */
export function overflowsAlong(
  box: HTMLElement,
  items: readonly HTMLElement[],
  axis: Axis = "horizontal",
): boolean {
  const style = getComputedStyle(box);
  const down = axis === "vertical";
  const starts = items.map((item) => (down ? item.offsetTop : item.offsetLeft));
  const ends = items.map((item) =>
    down ? item.offsetTop + item.offsetHeight : item.offsetLeft + item.offsetWidth,
  );
  if (starts.length === 0) return false;
  const needed = Math.max(...ends) - Math.min(...starts);
  const room = down
    ? box.clientHeight - pixels(style.paddingTop) - pixels(style.paddingBottom)
    : box.clientWidth - pixels(style.paddingLeft) - pixels(style.paddingRight);
  return needed - room > 1;
}

/**
 * Scrolls `box` along one axis, and nothing else, until `item` is inside its scroll padding.
 * For a row that scrolls in its own box: `scrollIntoView` would take the page along.
 */
export function revealAlong(box: HTMLElement, item: HTMLElement, axis: Axis = "horizontal"): void {
  const style = getComputedStyle(box);
  const frame = box.getBoundingClientRect();
  const rect = item.getBoundingClientRect();
  if (axis === "vertical") {
    const above = frame.top + pixels(style.scrollPaddingTop) - rect.top;
    const below = rect.bottom - (frame.bottom - pixels(style.scrollPaddingBottom));
    if (above > 0) box.scrollTop -= above;
    else if (below > 0) box.scrollTop += Math.min(below, -above);
    return;
  }
  const before = frame.left + pixels(style.scrollPaddingLeft) - rect.left;
  const after = rect.right - (frame.right - pixels(style.scrollPaddingRight));
  if (before > 0) box.scrollLeft -= before;
  else if (after > 0) box.scrollLeft += Math.min(after, -before);
}
