import type { Attachment } from "svelte/attachments";
import type { ScrollAreaOrientation } from "./types.js";

// Which edges of a scrolling element have content beyond them, and what keeps that answer
// current. `ScrollArea` marks its edges from it. So does the body of a modal, which is no
// `ScrollArea`: it takes no name of its own and is no tab stop.

export interface Edges {
  top: boolean;
  bottom: boolean;
  left: boolean;
  right: boolean;
}

// Scroll positions are fractional on scaled displays.
const slack = 1;

/** Whether the area has more than it shows, on an axis it scrolls on. */
export function overflows(area: HTMLElement, orientation: ScrollAreaOrientation): boolean {
  const down = orientation !== "horizontal" && area.scrollHeight - area.clientHeight > slack;
  const across = orientation !== "vertical" && area.scrollWidth - area.clientWidth > slack;
  return down || across;
}

/** The edges with content beyond them, at this moment. */
export function edgesOf(area: HTMLElement, orientation: ScrollAreaOrientation): Edges {
  const vertical = orientation !== "horizontal";
  const horizontal = orientation !== "vertical";
  const down = area.scrollHeight - area.clientHeight;
  const across = area.scrollWidth - area.clientWidth;
  // In a right-to-left area the position counts down from zero.
  const offset = Math.abs(area.scrollLeft);
  const rightToLeft = getComputedStyle(area).direction === "rtl";
  const beforeStart = horizontal && offset > slack;
  const afterEnd = horizontal && offset < across - slack;
  return {
    top: vertical && area.scrollTop > slack,
    bottom: vertical && area.scrollTop < down - slack,
    left: rightToLeft ? afterEnd : beforeStart,
    right: rightToLeft ? beforeStart : afterEnd,
  };
}

/**
 * Calls `update` now, and whenever the area scrolls, changes size or gets other content.
 * Returns what ends it.
 */
export function watchScrolling(area: HTMLElement, update: () => void): () => void {
  const resize = new ResizeObserver(update);
  let frame = 0;
  const observeContent = (): void => {
    resize.disconnect();
    resize.observe(area);
    for (const child of area.children) resize.observe(child);
  };
  // What is observed is the area and its own children: what changes further in changes their
  // size. Other children are observed a frame later. This can run between two reports of a
  // ResizeObserver (a layer inside measures with a probe there), and an element that is
  // observed again at that moment is a loop to a browser, which reports an error.
  const content = new MutationObserver((records) => {
    update();
    if (!records.some((record) => record.target === area)) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(observeContent);
  });
  content.observe(area, { childList: true, subtree: true });
  observeContent();
  update();
  area.addEventListener("scroll", update, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    content.disconnect();
    area.removeEventListener("scroll", update);
  };
}

function mark(area: HTMLElement, edges: Edges): void {
  const { dataset } = area;
  if (edges.top) dataset.overflowTop = "";
  else delete dataset.overflowTop;
  if (edges.bottom) dataset.overflowBottom = "";
  else delete dataset.overflowBottom;
  if (edges.left) dataset.overflowLeft = "";
  else delete dataset.overflowLeft;
  if (edges.right) dataset.overflowRight = "";
  else delete dataset.overflowRight;
}

/**
 * Marks the element it is attached to with `data-overflow-top` and the like, one for each edge
 * that has content beyond it. The fade is `edgeFades` in the recipes, on an element that also
 * has `data-shadows`.
 */
export function scrollEdges(
  orientation: ScrollAreaOrientation = "vertical",
): Attachment<HTMLElement> {
  return (area) => {
    let shown = "";
    const stop = watchScrolling(area, () => {
      const edges = edgesOf(area, orientation);
      const next = JSON.stringify(edges);
      if (next === shown) return;
      shown = next;
      mark(area, edges);
    });
    return () => {
      stop();
      mark(area, { top: false, bottom: false, left: false, right: false });
    };
  };
}
