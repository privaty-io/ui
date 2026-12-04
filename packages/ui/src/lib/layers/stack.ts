// Which overlays are open, which was opened from which, and what closes when. Every overlay
// that takes part in dismissal is a layer here from the moment it opens until it starts to
// leave. This is module state, and only ever written in the browser.

export type LayerKind = "modal" | "popup";

/** The causes the stack itself closes a layer for. `null`: closed with nothing to report. */
export type StackReason = "escape" | "outside-press" | "focus-out" | null;

export interface Layer {
  kind: LayerKind;
  surface: () => HTMLElement | null;
  trigger: () => HTMLElement | null;
  /**
   * The box the trigger stands in, where the buttons beside it work the layer too: a press on
   * one of them is no press outside.
   */
  box?: () => Element | null;
  /** A modal's backdrop. A press on it is the press outside the modal. */
  backdrop?: () => HTMLElement | null;
  /** Closes the layer. False when it stayed open: a function binding refused. */
  close: (reason: StackReason) => boolean;
  closeOnEscape: () => boolean;
  closeOnOutsidePress: () => boolean;
  closeOnFocusOut: () => boolean;
}

interface Entry {
  layer: Layer;
  parent: Entry | null;
}

/** A tooltip. Hints are outside the stack: one is visible at a time, and they close nothing. */
export interface Hint {
  /** What it is a hint for. */
  target: () => Element | null;
  close: (reason: "escape" | null) => void;
}

const entries: Entry[] = [];
let hint: Hint | null = null;
let listening = false;

function ancestry(entry: Entry | null): Entry[] {
  const chain: Entry[] = [];
  for (let up = entry; up; up = up.parent) chain.push(up);
  return chain;
}

// Inside a layer: in its surface, on its trigger or in the trigger's box, or inside a layer
// that was opened from it.
function holds(entry: Entry, target: Node): boolean {
  const { layer } = entry;
  return (
    (layer.surface()?.contains(target) ?? false) ||
    (layer.trigger()?.contains(target) ?? false) ||
    (layer.box?.()?.contains(target) ?? false) ||
    entries.some((other) => other.parent === entry && holds(other, target))
  );
}

// From the innermost outwards. A layer that an earlier one took with it is skipped.
function eachOpen(visit: (entry: Entry) => void): void {
  for (const entry of entries.toReversed()) {
    if (entries.includes(entry)) visit(entry);
  }
}

// One press, one layer: the topmost. A tooltip closes too and does not use the key up, and a
// control that used it for itself (a search field clearing its text) keeps the layer open.
function onKeydown(event: KeyboardEvent): void {
  if (event.key !== "Escape" || event.isComposing) return;
  hint?.close("escape");
  if (event.defaultPrevented) return;
  const top = entries.at(-1)?.layer;
  if (top?.closeOnEscape() === true && top.close("escape")) event.preventDefault();
}

// A backdrop that scrolls its dialog has a scrollbar, and a press on that scrolls.
function onScrollbar(event: PointerEvent, veil: HTMLElement): boolean {
  const box = veil.getBoundingClientRect();
  const x = event.clientX - box.left - veil.clientLeft;
  return x < 0 || x >= veil.clientWidth;
}

// Decided where the press starts, so selecting text out of a popup does not close it. The
// press is left alone: what was pressed gets it. Nothing under a modal is reached, and the
// press outside a modal is the one on its backdrop: a notice above it is not outside.
function onPointerDown(event: PointerEvent): void {
  const { target } = event;
  if (!(target instanceof Node)) return;
  let reached = true;
  eachOpen((entry) => {
    const { layer } = entry;
    if (!reached) return;
    if (layer.kind === "modal") {
      reached = false;
      const veil = layer.backdrop?.();
      const pressed = event.button === 0 && veil === target && !onScrollbar(event, veil);
      if (pressed && layer.closeOnOutsidePress()) layer.close("outside-press");
    } else if (!holds(entry, target) && layer.closeOnOutsidePress()) {
      layer.close("outside-press");
    }
  });
}

// Focus arriving somewhere else is what counts. Focus that only went away (a press on a button
// in Safari, which focuses nothing) has not left.
function onFocusIn(event: FocusEvent): void {
  const { target } = event;
  if (!(target instanceof Node)) return;
  let reached = true;
  eachOpen((entry) => {
    const { layer } = entry;
    if (layer.kind === "modal") reached = false;
    if (!reached || holds(entry, target)) return;
    if (layer.closeOnFocusOut()) layer.close("focus-out");
  });
}

function listen(): void {
  if (listening) return;
  listening = true;
  // On the window and not capturing: after every handler in the page has had the key.
  window.addEventListener("keydown", onKeydown);
  window.addEventListener("pointerdown", onPointerDown, { capture: true });
  window.addEventListener("focusin", onFocusIn, { capture: true });
}

export interface OpenLayer {
  /** The surface of the layer this one was opened from. */
  below: () => HTMLElement | null;
  /** Whether no modal is above this one. */
  topModal: () => boolean;
  /** Takes the layer off the stack, and closes what was opened from it first. */
  remove: () => void;
}

/**
 * Puts a layer on the stack. `from` is what it was opened from (its trigger, its anchor, or
 * the element that had focus): the layer that holds it becomes the parent. Popups that are
 * not on the way up from there close first, so one chain of popups is open at a time.
 */
export function openLayer(layer: Layer, from: Element | null): OpenLayer {
  listen();
  const parent =
    entries.findLast((entry) => entry.layer.surface()?.contains(from) === true) ?? null;
  const kept = ancestry(parent);
  eachOpen((other) => {
    if (other.layer.kind === "popup" && !kept.includes(other)) other.layer.close(null);
  });
  const entry: Entry = { layer, parent };
  entries.push(entry);
  return {
    below: () => parent?.layer.surface() ?? null,
    topModal: () => entries.findLast((other) => other.layer.kind === "modal") === entry,
    remove: () => {
      eachOpen((other) => {
        if (other.parent === entry) other.layer.close(null);
      });
      const index = entries.indexOf(entry);
      if (index !== -1) entries.splice(index, 1);
    },
  };
}

/** Whether a hint is visible. The next one then opens without its delay. */
export function hintShowing(): boolean {
  return hint !== null;
}

/** Makes `next` the one visible hint, and returns what takes it away again. */
export function showHint(next: Hint): () => void {
  listen();
  if (hint !== next) hint?.close(null);
  hint = next;
  return () => {
    if (hint === next) hint = null;
  };
}

/**
 * Closes the popups and the hint that were opened from inside `region`, with nothing to report:
 * for a part of the page that stops taking input. A modal opened from there stays.
 */
export function closePopupsIn(region: Element): void {
  eachOpen((entry) => {
    const { layer } = entry;
    const from = layer.trigger() ?? layer.surface();
    if (layer.kind === "popup" && from !== null && region.contains(from)) layer.close(null);
  });
  const target = hint?.target();
  if (target && region.contains(target)) hint?.close(null);
}
