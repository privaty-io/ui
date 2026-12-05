import { followKeyboard } from "./keyboard.js";
import { keepPageStill } from "./page-still.js";

// What a modal does to the page around it: everything outside the topmost one is inert, the
// page does not scroll, and what has to stay usable over a modal stays so. The browser's own
// modal mode is not used, because it makes everything outside the dialog inert with no
// exception, the announcer and the notices included. This is module state, and only ever
// written in the browser.

/**
 * Marks what stays usable while a modal is open: the announcer's regions, and a region of
 * notices. One that is itself in the top layer is put back above each modal that opens.
 */
export const exemptAttribute = "data-layer-exempt";
const exempt = `[${exemptAttribute}]`;

interface Modal {
  surface: HTMLElement;
  backdrop: HTMLElement | null;
  /** On its way out. It still keeps the page from scrolling, and no longer from taking input. */
  leaving: boolean;
}

const modals: Modal[] = [];
const regions = new Set<HTMLElement>();
let inerted: HTMLElement[] = [];
let release: (() => void) | null = null;

// Everything under `parent` that holds nothing of `keep`. A branch that does is gone into, so
// that what is kept stays reachable and only what is beside it goes.
function outside(parent: Element, keep: Element[], found: HTMLElement[]): void {
  for (const child of parent.children) {
    if (!(child instanceof HTMLElement) || keep.includes(child)) continue;
    if (keep.some((kept) => child.contains(kept))) outside(child, keep, found);
    else if (!child.inert) found.push(child);
  }
}

function isolate(): void {
  for (const element of inerted) {
    // A surface on its way out is inert by its own doing, and stays so.
    if (element.dataset.state !== "closed") element.inert = false;
  }
  inerted = [];
  const top = modals.findLast((modal) => !modal.leaving);
  // A region that is inert by itself would take a modal written inside it along. While that
  // modal is the topmost, what is beside it in the region is inert by the modal's doing.
  for (const region of regions)
    region.inert = top?.surface.isConnected !== true || !region.contains(top.surface);
  if (!top) return;
  const keep: Element[] = [top.surface, ...document.querySelectorAll(exempt)];
  if (top.backdrop) keep.push(top.backdrop);
  // The veil of a modal that is leaving goes on taking the presses that were meant for it.
  for (const { leaving, backdrop } of modals) if (leaving && backdrop) keep.push(backdrop);
  outside(document.body, keep, inerted);
  for (const element of inerted) element.inert = true;
}

// The top layer is in the order things were shown. Showing a notice region again puts it
// above the modal that has just opened.
function raise(): void {
  for (const region of document.querySelectorAll<HTMLElement>(`${exempt}:popover-open`)) {
    region.hidePopover();
    region.showPopover();
  }
}

function lockScroll(): () => void {
  const root = document.documentElement;
  const { overflow, scrollbarGutter } = root.style;
  // A scrollbar that takes room keeps its room, so nothing moves sideways.
  const bar = window.innerWidth - root.clientWidth;
  root.style.overflow = "hidden";
  if (bar > 0 && getComputedStyle(root).scrollbarGutter === "auto") {
    root.style.scrollbarGutter = "stable";
  }
  return () => {
    root.style.overflow = overflow;
    root.style.scrollbarGutter = scrollbarGutter;
  };
}

function engage(): () => void {
  const unlock = lockScroll();
  const unfollow = followKeyboard(() => {
    const top = modals.at(-1);
    // A dialog stands inside its backdrop, which is what scrolls it.
    const inside = top?.backdrop?.contains(top.surface) === true;
    return (
      top && { surface: top.surface, within: inside && top.backdrop ? top.backdrop : top.surface }
    );
  });
  const free = keepPageStill();
  return () => {
    unlock();
    unfollow();
    free();
  };
}

/**
 * Makes the page modal around a surface that has just been shown, and returns what ends it.
 * Call it for as long as the surface can be seen, its way out included, and say with
 * `modalLeaves` when that way out begins.
 */
export function holdModal(surface: HTMLElement, backdrop: HTMLElement | null): () => void {
  const modal: Modal = { surface, backdrop, leaving: false };
  modals.push(modal);
  release ??= engage();
  isolate();
  raise();
  return () => {
    const index = modals.indexOf(modal);
    if (index !== -1) modals.splice(index, 1);
    isolate();
    if (modals.length === 0) {
      release?.();
      release = null;
    }
  };
}

/**
 * Says that a held modal is on its way out, or has turned back. The page takes input again
 * from the moment the modal starts to leave, so that what it was opened from has the focus
 * back at once: focus that waits on the body for the way out is "blank" to a screen reader.
 * The page goes on not scrolling until the modal is let go.
 */
export function modalLeaves(surface: HTMLElement, leaving: boolean): void {
  const modal = modals.find((held) => held.surface === surface);
  if (!modal || modal.leaving === leaving) return;
  modal.leaving = leaving;
  isolate();
}

/**
 * Makes a region of the page inert for as long as it is held: a part that is being reloaded.
 * A modal that is open inside it stays usable. Returns what gives the region back.
 */
export function holdRegion(region: HTMLElement): () => void {
  regions.add(region);
  isolate();
  return () => {
    regions.delete(region);
    region.inert = false;
    isolate();
  };
}
