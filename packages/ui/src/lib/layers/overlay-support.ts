import { on } from "svelte/events";
import { focusQuietly } from "../focus-scope/focus.js";

// The small things an `Overlay` does to the page around its surface.

// A surface that is written inside its backdrop is no popover: it shows with the backdrop.
export function show(surface: HTMLElement): void {
  if (surface.popover !== null && !surface.matches(":popover-open")) surface.showPopover();
}

export function hide(surface: HTMLElement | null): void {
  if (surface?.isConnected === true && surface.matches(":popover-open")) surface.hidePopover();
}

// A key pressed while a modal leaves belongs to nothing: the modal has been dealt with, and
// the page is not back yet. A second Enter must not reach what the first one uncovers.
export function swallow(event: KeyboardEvent): void {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  event.preventDefault();
  event.stopPropagation();
}

// The press that closed a layer may be putting focus on what was pressed, and a press on
// nothing takes focus away when it ends. Returns what asks for `run`: it runs once that is
// asked and the press is over.
export function afterPress(run: () => void): () => void {
  let over = false;
  let asked = false;
  const press = new AbortController();
  const settle = (): void => {
    press.abort();
    over = true;
    if (asked) run();
  };
  window.addEventListener("pointerup", settle, { capture: true, signal: press.signal });
  window.addEventListener("pointercancel", settle, { capture: true, signal: press.signal });
  return () => {
    asked = true;
    if (over) run();
  };
}

// Focus that was on something which has left the page goes to the surface, and not to
// nowhere. Returns what stops the watching.
export function keepFocusIn(surface: HTMLElement): () => void {
  const first = document.activeElement;
  let last: Element | null = surface.contains(first) ? first : null;
  const stop = on(surface, "focusin", (event) => {
    last = event.target instanceof Element ? event.target : null;
  });
  const removals = new MutationObserver(() => {
    const active = document.activeElement;
    if (last?.isConnected !== false || (active !== null && active !== document.body)) return;
    last = null;
    focusQuietly(surface);
  });
  removals.observe(surface, { childList: true, subtree: true });
  return () => {
    stop();
    removals.disconnect();
  };
}
