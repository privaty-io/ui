import type { Attachment } from "svelte/attachments";
import {
  availableSize,
  choosePlacement,
  positionAt,
  sideOf,
  type AnchorPositionOptions,
  type AnchorRect,
} from "./compute.js";
import { visibleFrame } from "../presentation/visible-frame.js";
import type { Placement } from "../types.js";

// Keeping a floating element beside its anchor: it measures, asks `compute.ts` where the element
// goes, and writes that as fixed coordinates, again whenever something that decides it changes.

export interface AnchorToOptions extends Omit<AnchorPositionOptions, "offset"> {
  /**
   * The gap to the anchor in pixels. A function is asked once, when the element is first
   * shown: a length that comes from a token (`lengthAt`) measures as zero in an element that
   * is not rendered, which a closed popover is.
   */
  offset?: number | (() => number);
}

interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
}

function px(value: number): string {
  return `${String(value)}px`;
}

function clamp(value: number, size: number, viewport: number, padding: number): number {
  return Math.max(padding, Math.min(value, viewport - padding - size));
}

const written = [
  "left",
  "top",
  "visibility",
  "--ui-anchor-width",
  "--ui-anchor-height",
  "--ui-available-width",
  "--ui-available-height",
  "--ui-transform-origin",
];

interface Size {
  width: number;
  height: number;
}

interface Following {
  node: HTMLElement;
  anchor: Element | AnchorRect;
  given: AnchorToOptions;
  /** The options with the offset as a number, from the first time the element is shown. */
  options: AnchorPositionOptions | null;
  /** Whether the anchor element can be seen. A rectangle always can. */
  inView: boolean;
  /** Whether the element was cut down to its room the last time it was placed. */
  capped: boolean;
}

function sizeOf(node: HTMLElement): Size {
  return { width: node.offsetWidth, height: node.offsetHeight };
}

function rectOf(anchor: Element | AnchorRect): Frame {
  const box: AnchorRect = anchor instanceof Element ? anchor.getBoundingClientRect() : anchor;
  return { x: box.x, y: box.y, width: box.width ?? 0, height: box.height ?? 0 };
}

function setRoom(style: CSSStyleDeclaration, size: Size): void {
  style.setProperty("--ui-available-width", px(size.width));
  style.setProperty("--ui-available-height", px(size.height));
}

// What is scrolled inside the element, and how far. Measuring gives the element all the room
// there is for a moment, and a browser brings a list that is scrolled to its end back up for
// that. Only an element that was cut down to its room has such a list.
function scrolledIn(node: HTMLElement): (() => void)[] {
  const back: (() => void)[] = [];
  for (const element of [node, ...node.querySelectorAll("*")]) {
    const { scrollLeft, scrollTop } = element;
    if (scrollLeft === 0 && scrollTop === 0) continue;
    back.push(() => {
      element.scrollTo(scrollLeft, scrollTop);
    });
  }
  return back;
}

// Where the element goes, in the coordinates of what can be seen, and the size it has there.
function fit(
  node: HTMLElement,
  options: AnchorPositionOptions,
  rect: Frame,
  view: Frame,
): { placement: Placement; x: number; y: number; floating: Size; capped: boolean } {
  const padding = options.viewportPadding ?? 8;
  // The natural size first. Flipping goes by it: a size that was capped to the room on one
  // side would always fit there.
  setRoom(node.style, { width: view.width - padding * 2, height: view.height - padding * 2 });
  const natural = sizeOf(node);
  const local = { ...rect, x: rect.x - view.x, y: rect.y - view.y };
  const input = { ...options, anchor: local, floating: natural, viewport: view };
  const placement = choosePlacement(input);
  const available = availableSize(placement, input);
  setRoom(node.style, available);
  const capped = natural.width > available.width || natural.height > available.height;
  const floating = capped ? sizeOf(node) : natural;
  return { placement, floating, capped, ...positionAt(placement, { ...input, floating }) };
}

// The point of the element that faces the middle of its anchor: what a scale grows from.
function originOf(placement: Placement, rect: Frame, left: number, top: number): string {
  const across = px(rect.x + rect.width / 2 - left);
  const down = px(rect.y + rect.height / 2 - top);
  const origins = {
    top: `${across} 100%`,
    bottom: `${across} 0px`,
    left: `100% ${down}`,
    right: `0px ${down}`,
  };
  return origins[sideOf(placement)];
}

function optionsOf(state: Following): AnchorPositionOptions {
  const { given } = state;
  state.options ??= {
    ...given,
    offset: typeof given.offset === "function" ? given.offset() : given.offset,
  };
  return state.options;
}

function place(state: Following): void {
  const { node, anchor } = state;
  const { style } = node;
  // Not shown yet: a closed popover. It positions itself when it gets a size.
  if (node.getClientRects().length === 0) return;
  const options = optionsOf(state);
  const view = visibleFrame();
  const rect = rectOf(anchor);
  style.setProperty("--ui-anchor-width", px(rect.width));
  style.setProperty("--ui-anchor-height", px(rect.height));
  if (options.matchAnchorWidth === true) style.minWidth = px(rect.width);
  const scrolled = state.capped ? scrolledIn(node) : [];
  const fitted = fit(node, options, rect, view);
  state.capped = fitted.capped;
  for (const back of scrolled) back();

  // An anchor that cannot be seen takes its element with it, except from under the user: an
  // element that holds focus stays, at the nearest edge.
  const away = anchor instanceof Element && (!anchor.isConnected || !state.inView);
  const held = away && node.contains(document.activeElement);
  const padding = options.viewportPadding ?? 8;
  const { floating } = fitted;
  const x = held ? clamp(fitted.x, floating.width, view.width, padding) : fitted.x;
  const y = held ? clamp(fitted.y, floating.height, view.height, padding) : fitted.y;
  // Counted from the layout viewport, as a fixed element is. See `visibleFrame`.
  const left = Math.round(x + view.x - view.originX);
  const top = Math.round(y + view.y - view.originY);
  style.left = px(left);
  style.top = px(top);
  style.visibility = away && !held ? "hidden" : "";
  node.dataset.placement = fitted.placement;
  const corner = { left: left + view.originX, top: top + view.originY };
  style.setProperty(
    "--ui-transform-origin",
    originOf(fitted.placement, rect, corner.left, corner.top),
  );
}

// The sizes of the element and its anchor. Placing changes the element's own size (its room,
// and its least width beside a wider anchor), and a size that changes while it is being
// reported is what a browser calls a loop, and reports as an error. So the element is not
// observed while it is placed, and is observed again a frame later. That reports once more,
// with the size it was left with, which is not news.
function followSizes(state: Following, update: () => void): () => void {
  const { node, anchor } = state;
  let left: Size | null = null;
  let frame = 0;
  const sizes = new ResizeObserver((entries) => {
    const size = sizeOf(node);
    const own = entries.every((entry) => entry.target === node);
    if (own && left && size.width === left.width && size.height === left.height) return;
    sizes.unobserve(node);
    update();
    left = sizeOf(node);
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      sizes.observe(node);
    });
  });
  sizes.observe(node);
  if (anchor instanceof Element) sizes.observe(anchor);
  return () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
  };
}

// Everything that can move the anchor or change a size. Returns what stops it.
function follow(state: Following, update: () => void): () => void {
  const { node, anchor } = state;
  const stopSizes = followSizes(state, update);
  const views = new IntersectionObserver((entries) => {
    state.inView = entries.at(-1)?.isIntersecting ?? true;
    update();
  });
  if (anchor instanceof Element) views.observe(anchor);
  const controller = new AbortController();
  const { signal } = controller;
  // Capturing: the scroll of any ancestor moves the anchor, and scroll events do not bubble.
  // What scrolls inside the element itself moves nothing.
  const scrolled = (event: Event): void => {
    if (event.target instanceof Node && node.contains(event.target)) return;
    update();
  };
  window.addEventListener("scroll", scrolled, { capture: true, passive: true, signal });
  window.addEventListener("resize", update, { signal });
  window.visualViewport?.addEventListener("resize", update, { signal });
  window.visualViewport?.addEventListener("scroll", update, { signal });
  node.addEventListener("focusin", update, { signal });
  node.addEventListener("focusout", update, { signal });
  return () => {
    controller.abort();
    stopSizes();
    views.disconnect();
  };
}

/**
 * Keeps the element it is attached to beside `anchor`: an element, or a point or rectangle in
 * viewport coordinates. The element has to be `position: fixed`; one in the top layer is.
 *
 * It follows the anchor through scrolling and resizing, is hidden while the anchor is out of
 * view (unless focus is inside it), and says what it did on the element: `data-placement`, and
 * `--ui-anchor-width`, `--ui-anchor-height`, `--ui-available-width`, `--ui-available-height`
 * and `--ui-transform-origin`. Cap the element's size with the available ones, so that it
 * scrolls inside instead of leaving the viewport.
 *
 * A rectangle does not move: attach again with a new one. No anchor does nothing.
 */
export function anchorTo(
  anchor: Element | AnchorRect | null | undefined,
  options: AnchorToOptions = {},
): Attachment<HTMLElement> {
  return (node): (() => void) | undefined => {
    if (!anchor) return undefined;
    const state: Following = {
      node,
      anchor,
      given: options,
      options: null,
      inView: true,
      capped: false,
    };
    const update = (): void => {
      place(state);
    };
    const stop = follow(state, update);
    update();
    return () => {
      stop();
      for (const property of written) node.style.removeProperty(property);
      if (options.matchAnchorWidth === true) node.style.removeProperty("min-width");
      delete node.dataset.placement;
    };
  };
}

/**
 * The pixels a CSS length comes to where `node` stands. For a token that a prop in pixels
 * falls back to: `lengthAt(panel, "var(--ui-popup-offset, 0px)")`.
 */
export function lengthAt(node: HTMLElement, length: string): number {
  const probe = document.createElement("div");
  probe.style.cssText = `position:fixed;visibility:hidden;pointer-events:none;height:0;width:${length}`;
  node.append(probe);
  const { width } = probe.getBoundingClientRect();
  probe.remove();
  return width;
}
