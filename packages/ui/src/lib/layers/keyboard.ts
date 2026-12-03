import { focusQuietly, takesText } from "../focus-scope/focus.js";
import { visibleFrame } from "../presentation/visible-frame.js";

// What an on-screen keyboard does to a modal. It makes the visual viewport smaller and leaves
// the layout viewport as it was, and with it every CSS unit and everything that is
// `position: fixed`. A browser then pans the visual viewport inside the layout viewport, to
// bring the field that has focus above the keyboard. Modals are placed against what is
// published here, where the visual viewport is and how tall, and the page is kept where it is.

const heightName = "--ui-visual-viewport-height";
const topName = "--ui-visual-viewport-top";

/** The topmost modal: its surface, and what its fields are scrolled in. */
export interface TopModal {
  surface: HTMLElement;
  /** The surface, or the backdrop of a dialog, which scrolls the dialog as a whole. */
  within: HTMLElement;
}

// iOS draws the page under its toolbar and around its keyboard, and nothing that is fixed
// below the end of the layout viewport. A page that was panned for the keyboard ends in a
// strip of bare page there, with no backdrop on it. `-webkit-touch-callout` is a property
// only iOS has.
function drawsUnderKeyboard(): boolean {
  return CSS.supports("-webkit-touch-callout", "none");
}

function scrollsDown(box: HTMLElement): boolean {
  const { overflowY } = getComputedStyle(box);
  return (overflowY === "auto" || overflowY === "scroll") && box.scrollHeight > box.clientHeight;
}

// How near an edge a field may be shown, where nothing says more.
const margin = 8;

// A computed scroll padding is a length in pixels, or `auto`, which is none.
function pixels(length: string): number {
  return length.endsWith("px") ? Number(length.slice(0, -2)) : 0;
}

// Where in a scrolling box a field is shown: inside the box's scroll padding, which is where
// its edges fade, and inside what can be seen of the page.
function seen(box: HTMLElement): { top: number; bottom: number } {
  const frame = box.getBoundingClientRect();
  const view = visibleFrame();
  const style = getComputedStyle(box);
  const before = Math.max(pixels(style.scrollPaddingTop), margin);
  const after = Math.max(pixels(style.scrollPaddingBottom), margin);
  return {
    top: Math.max(frame.top + before, view.y + margin),
    bottom: Math.min(frame.bottom - after, view.y + view.height - margin),
  };
}

/** Scrolls what scrolls inside `within`, each box as little as it takes, until `field` is shown. */
export function revealIn(within: HTMLElement, field: Element): void {
  for (let box = field.parentElement; box && within.contains(box); box = box.parentElement) {
    if (!scrollsDown(box)) continue;
    const frame = seen(box);
    const rect = field.getBoundingClientRect();
    const above = frame.top - rect.top;
    const below = rect.bottom - frame.bottom;
    if (above > 0) box.scrollTop -= above;
    else if (below > 0) box.scrollTop += Math.min(below, -above);
  }
}

function reveal(modal: TopModal | undefined): void {
  const active = document.activeElement;
  if (!modal || !(active instanceof HTMLElement) || !modal.within.contains(active)) return;
  if (takesText(active)) revealIn(modal.within, active);
}

// Focus that is on its way to a field in the modal is put there first, without the panning:
// the browser's own step then finds it there. The modal comes above the keyboard by itself,
// and the page stays where the backdrop covers it.
function keepUnpanned(top: () => TopModal | undefined, signal: AbortSignal): void {
  // Moving focus is itself a focus that leaves something.
  let moving = false;
  const onFocusOut = (event: FocusEvent): void => {
    const modal = top();
    const next = event.relatedTarget;
    if (moving || !modal) return;
    const { surface, within } = modal;
    if (!(event.target instanceof Node) || !within.contains(event.target)) return;
    if (next instanceof HTMLElement && surface.contains(next) && takesText(next)) {
      moving = true;
      next.focus({ preventScroll: true });
      moving = false;
      revealIn(within, next);
      return;
    }
    if (next !== null) return;
    // The keyboard's own way to close it leaves focus on nothing. From the surface, the next
    // press on a field is a move again.
    queueMicrotask(() => {
      const lost = document.activeElement === null || document.activeElement === document.body;
      if (lost && top()?.surface === surface && !surface.inert) focusQuietly(surface);
    });
  };
  // Not capturing: after every handler of the field that is left.
  document.addEventListener("focusout", onFocusOut, { signal });
}

/**
 * Publishes where the visual viewport is and how tall, as custom properties on the root, and
 * keeps the field that has focus in `top()`, the topmost modal, in sight as they change.
 * Returns what ends it.
 */
export function followKeyboard(top: () => TopModal | undefined): () => void {
  const root = document.documentElement;
  const view = window.visualViewport;
  if (!view) return () => {};
  const controller = new AbortController();
  const { signal } = controller;
  let settled: ReturnType<typeof setTimeout> | undefined;
  const clear = (): void => {
    root.style.removeProperty(heightName);
    root.style.removeProperty(topName);
  };
  const write = (): void => {
    const modal = top();
    // Zoomed in by pinching, the visual viewport is a part of the page and not its size.
    if (!modal || Math.abs(view.scale - 1) > 0.01) {
      clear();
      return;
    }
    // Where a fixed element has to stand to be at the top of what is seen. On iOS that is
    // not always the viewport's own `offsetTop`: see `visibleFrame`.
    const frame = visibleFrame();
    root.style.setProperty(heightName, `${String(frame.height)}px`);
    root.style.setProperty(topName, `${String(Math.max(frame.y - frame.originY, 0))}px`);
    reveal(modal);
  };
  const update = (): void => {
    write();
    // WebKit can report the size at once and the place a moment later.
    clearTimeout(settled);
    settled = setTimeout(write, 100);
  };
  write();
  view.addEventListener("resize", update, { signal });
  view.addEventListener("scroll", update, { signal });
  // A modal takes its place above the keyboard in a transition: a drawer gets shorter, a
  // dialog's room does. What it can scroll to is only final when that has ended.
  const onTransitionEnd = (event: TransitionEvent): void => {
    const modal = top();
    if (event.target === modal?.within || event.target === modal?.surface) reveal(modal);
  };
  document.addEventListener("transitionend", onTransitionEnd, { signal });
  if (drawsUnderKeyboard()) keepUnpanned(top, signal);
  return () => {
    controller.abort();
    clearTimeout(settled);
    clear();
  };
}
