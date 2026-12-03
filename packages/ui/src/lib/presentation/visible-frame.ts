// What can be seen of the page, in the coordinates `getBoundingClientRect` uses.
//
// By the standard those count from the layout viewport, and the visual viewport says where it
// stands in that. WebKit counts them from the visual viewport itself: once a keyboard has
// panned the page, or a pinch has, an element at the top of what is seen has a `top` of zero
// there and of `offsetTop` elsewhere. `left` and `top` of a fixed element count from the layout
// viewport everywhere, so a fixed element tells the two apart.
//
// iOS also pans past the end of the page, and then says a smaller `offsetTop` than is true.
// Where a fixed element stands is still right, and what is seen still starts at zero.

export interface VisibleFrame {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Where the layout viewport starts, in the same coordinates: what `position: fixed` counts from. */
  originX: number;
  originY: number;
}

function layoutOrigin(visual: VisualViewport): { x: number; y: number } {
  // Nothing to tell apart while the two start at the same place.
  if (visual.offsetLeft === 0 && visual.offsetTop === 0) return { x: 0, y: 0 };
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none";
  document.documentElement.append(probe);
  const { left, top } = probe.getBoundingClientRect();
  probe.remove();
  return { x: left, y: top };
}

/**
 * The visual viewport, in the coordinates `getBoundingClientRect` uses. It has no scrollbars
 * in it, and an on-screen keyboard and a pinch make it smaller. Subtract the origin from a
 * point in it to get the `left` and `top` of a fixed element.
 */
export function visibleFrame(): VisibleFrame {
  const visual = window.visualViewport;
  if (!visual) {
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    return { x: 0, y: 0, width, height, originX: 0, originY: 0 };
  }
  const origin = layoutOrigin(visual);
  // A layout viewport that does not start at zero: places are counted from what is seen.
  const fromVisual = origin.x !== 0 || origin.y !== 0;
  return {
    x: fromVisual ? 0 : visual.offsetLeft,
    y: fromVisual ? 0 : visual.offsetTop,
    width: visual.width,
    height: visual.height,
    originX: origin.x,
    originY: origin.y,
  };
}
