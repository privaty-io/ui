import { BROWSER } from "esm-env";
import type { Presentation } from "../types.js";

// The library's one definition of a compact viewport and of a coarse pointer. The breakpoint
// is the theme's: `theme.css` publishes it on the root element, and it goes to a media query
// as it is written there. What is read here is module state, and only ever written in the
// browser.

const coarse = "(pointer: coarse)";

function compact(): string {
  const root = getComputedStyle(document.documentElement);
  const breakpoint = root.getPropertyValue("--ui-compact-breakpoint").trim();
  return `(width < ${breakpoint === "" ? "40rem" : breakpoint})`;
}

/** Whether the viewport is compact at this moment. For a decision made as something opens. */
export function isCompact(): boolean {
  return BROWSER && window.matchMedia(compact()).matches;
}

/** Whether the primary pointer is a finger, at this moment. */
export function isCoarse(): boolean {
  return BROWSER && window.matchMedia(coarse).matches;
}

/**
 * Does `setup` while the primary pointer is a finger, and what it returns when it stops being
 * one: for a listener that has no business on a page with a mouse. Returns what ends it.
 */
export function whileCoarse(setup: () => () => void): () => void {
  const query = window.matchMedia(coarse);
  let undo: (() => void) | null = null;
  const follow = (): void => {
    undo?.();
    undo = query.matches ? setup() : null;
  };
  follow();
  query.addEventListener("change", follow);
  return () => {
    query.removeEventListener("change", follow);
    undo?.();
  };
}

/**
 * How an anchored popup shows itself. Ask as it opens and keep the answer until it has closed:
 * a surface is not swapped under the user's hands.
 */
export function presentationFor(choice: Presentation = "auto"): "popover" | "sheet" {
  if (choice !== "auto") return choice;
  return isCompact() ? "sheet" : "popover";
}

class Viewport {
  compact = $state(false);
  coarsePointer = $state(false);
  #watching = false;

  watch(): void {
    if (this.#watching) return;
    this.#watching = true;
    const width = window.matchMedia(compact());
    const pointer = window.matchMedia(coarse);
    const read = (): void => {
      this.compact = width.matches;
      this.coarsePointer = pointer.matches;
    };
    width.addEventListener("change", read);
    pointer.addEventListener("change", read);
    read();
  }
}

const viewport = new Viewport();

export interface UiViewport {
  /** The viewport is narrower than the compact breakpoint. */
  readonly compact: boolean;
  /** The device's primary pointer is a finger. */
  readonly coarsePointer: boolean;
}

/**
 * What the viewport is like, for behavior that starts after an interaction: which of two
 * components to open, whether a toggle opens a drawer. Call it while a component initializes;
 * the properties are reactive.
 *
 * Both are `false` on a server and until the page has hydrated, so server markup never depends
 * on them. Layout that has to be right at first paint uses the `max-ui-compact:` and
 * `ui-compact:` variants instead, which break at the same width.
 */
export function getUiViewport(): UiViewport {
  $effect(() => {
    viewport.watch();
  });
  return {
    get compact() {
      return viewport.compact;
    },
    get coarsePointer() {
      return viewport.coarsePointer;
    },
  };
}
