import type { Attachment } from "svelte/attachments";
import { visibleFrame } from "../presentation/visible-frame.js";

interface Span {
  start: number;
  end: number;
}

function clip(span: Span, start: number, end: number): Span {
  return { start: Math.max(span.start, start), end: Math.min(span.end, end) };
}

// What can be seen of `region`: what the viewport and every ancestor that clips leave of it.
function visiblePart(region: HTMLElement): { x: Span; y: Span } {
  const box = region.getBoundingClientRect();
  const view = visibleFrame();
  let x = clip({ start: box.left, end: box.right }, view.x, view.x + view.width);
  let y = clip({ start: box.top, end: box.bottom }, view.y, view.y + view.height);
  for (let parent = region.parentElement; parent; parent = parent.parentElement) {
    const style = getComputedStyle(parent);
    const edge = parent.getBoundingClientRect();
    if (style.overflowX !== "visible") x = clip(x, edge.left, edge.right);
    if (style.overflowY !== "visible") y = clip(y, edge.top, edge.bottom);
  }
  return { x, y };
}

function place(node: HTMLElement, region: HTMLElement): void {
  const box = region.getBoundingClientRect();
  const { x, y } = visiblePart(region);
  // Out of sight altogether: the middle of the region, which is where the styles put it.
  const hidden = x.end <= x.start || y.end <= y.start;
  const left = (x.start + x.end) / 2 - box.left - region.clientLeft;
  const top = (y.start + y.end) / 2 - box.top - region.clientTop;
  node.style.left = hidden ? "" : `${String(left)}px`;
  node.style.top = hidden ? "" : `${String(top)}px`;
}

/**
 * Keeps the element it is attached to on the middle of what can be seen of `region`, through
 * scrolling and resizing. The element is positioned against the region's padding box and
 * centers itself on the point it is given.
 */
export function centerInView(region: () => HTMLElement | null): Attachment<HTMLElement> {
  return (node): (() => void) | undefined => {
    const root = region();
    if (!root) return undefined;
    let frame = 0;
    const later = (): void => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        place(node, root);
      });
    };
    const controller = new AbortController();
    const { signal } = controller;
    // Capturing: the scroll of any ancestor moves the region, and scroll events do not bubble.
    window.addEventListener("scroll", later, { capture: true, passive: true, signal });
    window.addEventListener("resize", later, { signal });
    window.visualViewport?.addEventListener("resize", later, { signal });
    window.visualViewport?.addEventListener("scroll", later, { signal });
    const sizes = new ResizeObserver(later);
    sizes.observe(root);
    place(node, root);
    return () => {
      controller.abort();
      sizes.disconnect();
      cancelAnimationFrame(frame);
    };
  };
}
