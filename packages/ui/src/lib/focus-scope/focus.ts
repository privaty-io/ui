import { isFocusable, tabStopsIn } from "../internal/focusable.js";

// Where focus goes when a layer opens, and where it returns when the layer closes.

// Whether the user is on the keyboard: decides if focus that the library moves shows its ring.
let keyboard = false;
let watching = false;

function note(event: Event): void {
  keyboard = event.type === "keydown";
}

/** Starts noting whether the last thing the user did was a key or a press. */
export function watchModality(): void {
  if (watching) return;
  watching = true;
  window.addEventListener("keydown", note, { capture: true });
  window.addEventListener("pointerdown", note, { capture: true });
}

/** Whether the last thing the user did was a key. False until `watchModality` has noted one. */
export function usingKeyboard(): boolean {
  return keyboard;
}

let moving = false;

/**
 * Focuses without scrolling the page, with the ring only when the keyboard is in use. A field
 * that is typed into always has it, as it has for a press: the ring says where the text goes.
 */
export function focusQuietly(element: HTMLElement): void {
  moving = true;
  try {
    element.focus({ preventScroll: true, focusVisible: keyboard || takesText(element) });
  } finally {
    moving = false;
  }
}

/**
 * Whether the focus event that is being handled is one the library caused, by moving focus
 * into a layer or back out of it. A hint does not open for it: the user did not go there.
 */
export function focusIsMoved(): boolean {
  return moving;
}

export type InitialFocus = "auto" | "none" | (() => HTMLElement | null);

const untyped = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "hidden",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

/** Whether it is a field that is typed into: focus on one raises an on-screen keyboard. */
export function takesText(element: HTMLElement): boolean {
  if (element instanceof HTMLInputElement) return !untyped.has(element.type);
  return element instanceof HTMLTextAreaElement || element.isContentEditable;
}

/**
 * Moves focus into a surface that has just opened: to what `choice` returns, else the element
 * marked `autofocus`, else the first one `Tab` stops at, else the surface. A close button
 * (`data-layer-close`) is the last resort among those, and so is a body that is a stop only so
 * that the keyboard can scroll it (`data-scroll-stop`). With `text` off, a text field that
 * would be first leaves focus on the surface: nothing raises a keyboard that was not asked
 * for, and reading starts at the top.
 */
export function focusInto(surface: HTMLElement, choice: InitialFocus = "auto", text = true): void {
  if (choice === "none") return;
  const chosen = typeof choice === "function" ? choice() : null;
  const stops = tabStopsIn(surface);
  const first = stops.find(
    (stop) => !("layerClose" in stop.dataset) && !("scrollStop" in stop.dataset),
  );
  const found = !text && first && takesText(first) ? surface : (first ?? stops[0]);
  const target = chosen ?? surface.querySelector<HTMLElement>("[autofocus]") ?? found ?? surface;
  focusQuietly(target);
}

/**
 * Keeps Tab inside a modal: past the last element to the first, and back. A popup inside that
 * has handled the key is left alone, and so is focus in a notice above the modal.
 */
export function tabWithin(event: KeyboardEvent, surface: HTMLElement, exempt: string): void {
  if (event.key !== "Tab" || event.defaultPrevented) return;
  const active = document.activeElement;
  if (active?.closest(exempt)) return;
  const stops = tabStopsIn(surface);
  const [first] = stops;
  const last = stops.at(-1);
  const inside = active !== null && active !== surface && surface.contains(active);
  const edge = event.shiftKey ? first : last;
  if (inside && active !== edge) return;
  event.preventDefault();
  const next = (event.shiftKey ? last : first) ?? surface;
  focusQuietly(next);
  // The other end of a modal that scrolls is out of sight.
  if (next !== surface) next.scrollIntoView({ block: "nearest", inline: "nearest" });
}

/** Where focus was when a layer opened, and the way up from there, for when it is gone. */
export interface FocusOrigin {
  element: HTMLElement | null;
  ancestors: HTMLElement[];
}

export function originOf(element: HTMLElement | null): FocusOrigin {
  const ancestors: HTMLElement[] = [];
  for (let up = element?.parentElement; up && up !== document.body; up = up.parentElement) {
    ancestors.push(up);
  }
  return { element, ancestors };
}

function takesFocus(element: HTMLElement): boolean {
  return (
    element.isConnected &&
    isFocusable(element) &&
    !element.closest("[inert]") &&
    element.getClientRects().length > 0
  );
}

/**
 * Returns focus to where it came from. An origin that is gone, disabled or hidden hands it to
 * its nearest ancestor that takes focus, then to `fallback` (the layer underneath), and else
 * lets it go, so that it is never left on something that is not there.
 */
export function focusBack(origin: FocusOrigin, fallback?: HTMLElement | null): void {
  const candidates = [origin.element, ...origin.ancestors].filter((element) => element !== null);
  const target = candidates.find((element) => takesFocus(element)) ?? fallback;
  if (target) focusQuietly(target);
  else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

/**
 * The tab stop that follows `origin` in the page, or the one before it: neither inside
 * `origin` nor inside `surface`, which is a layer that was opened from it.
 */
export function tabStopBeside(
  origin: HTMLElement,
  surface: HTMLElement,
  back: boolean,
): HTMLElement | undefined {
  const outside = tabStopsIn(document).filter(
    (stop) => !surface.contains(stop) && !origin.contains(stop),
  );
  const side = back ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
  const beside = outside.filter((stop) => (origin.compareDocumentPosition(stop) & side) !== 0);
  return back ? beside.at(-1) : beside[0];
}

/**
 * For `keydown` on a surface the page stays live behind. `Tab` past its last stop goes to what
 * follows `origin` in the page, and `Shift+Tab` before its first goes back to `origin` (or,
 * where that takes no focus, to what comes before it), wherever in the document the surface
 * itself is written. A control inside that has handled the key is left alone.
 */
export function tabOutOf(event: KeyboardEvent, surface: HTMLElement, origin: HTMLElement): void {
  if (event.key !== "Tab" || event.defaultPrevented) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const stops = tabStopsIn(surface);
  const active = document.activeElement;
  const edge = event.shiftKey ? (stops[0] ?? surface) : (stops.at(-1) ?? surface);
  if (active !== edge && !(event.shiftKey && active === surface)) return;
  const beside = tabStopBeside(origin, surface, event.shiftKey);
  const next = event.shiftKey && takesFocus(origin) ? origin : beside;
  if (!next) return;
  event.preventDefault();
  focusQuietly(next);
}
