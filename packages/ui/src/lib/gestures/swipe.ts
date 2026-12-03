import type { Attachment } from "svelte/attachments";
import type { Side } from "../types.js";

// Swiping a surface away, toward the edge it came from. One model for a mouse, a pen and a
// finger: the same thresholds, the same result, the same ways to cancel. Underneath, a finger
// goes through touch events and the others through pointer events: a browser ends the pointer
// stream of a touch the moment it starts to scroll, which is the moment a swipe on scrollable
// content has to be judged.
//
// With a mouse or a pen a swipe starts on a grip only (`data-swipe-grip`): a drag anywhere
// else selects text. A finger starts one anywhere, unless what is under it can still scroll
// the way the finger goes.

export interface SwipeOptions {
  /** The edge the surface came from, which is where it is swiped to. */
  toward: Side;
  /** Closes the surface. False when it stayed open: the close was refused. */
  dismiss: () => boolean;
  /** What fades as the surface goes. */
  backdrop?: () => HTMLElement | null;
}

/** Marks what a mouse or a pen can drag the surface by. */
export const gripAttribute = "data-swipe-grip";

// Mechanics, not tokens: how far before a press is a drag, how much of the surface has to be
// out, and how fast a flick is, in pixels per millisecond.
const slop = 6;
const share = 1 / 3;
const flick = 0.5;
const recent = 100;
const give = 16;

interface Drag {
  x: number;
  y: number;
  gripped: boolean;
  target: Element | null;
  /** Null until the press has moved far enough to say what it is. */
  ours: boolean | null;
  samples: { along: number; time: number }[];
}

const vertical = (toward: Side): boolean => toward === "top" || toward === "bottom";
const forward = (toward: Side): number => (toward === "bottom" || toward === "right" ? 1 : -1);

// Whether something between the finger and the surface would scroll for this drag.
function scrolls(target: Element | null, surface: HTMLElement, toward: Side): boolean {
  for (let node = target; node && node !== surface; node = node.parentElement) {
    if (node instanceof HTMLInputElement && node.type === "range") return true;
    const style = getComputedStyle(node);
    const overflow = vertical(toward) ? style.overflowY : style.overflowX;
    if (overflow === "auto" || overflow === "scroll") {
      const [at, size, room] = vertical(toward)
        ? [node.scrollTop, node.scrollHeight, node.clientHeight]
        : [node.scrollLeft, node.scrollWidth, node.clientWidth];
      const left = forward(toward) === 1 ? at : size - room - at;
      if (left > 1) return true;
    }
  }
  return false;
}

class Swipe {
  readonly #surface: HTMLElement;
  readonly #options: SwipeOptions;
  #drag: Drag | null = null;
  #stop: AbortController | null = null;

  constructor(surface: HTMLElement, options: SwipeOptions) {
    this.#surface = surface;
    this.#options = options;
  }

  get dragging(): boolean {
    return this.#drag?.ours === true;
  }

  begin(x: number, y: number, target: EventTarget | null): void {
    const element = target instanceof Element ? target : null;
    const gripped = (element?.closest(`[${gripAttribute}]`) ?? null) !== null;
    this.#drag = { x, y, gripped, target: element, ours: null, samples: [] };
    this.#stop = new AbortController();
    const { signal } = this.#stop;
    window.addEventListener("keydown", this.#onKey, { capture: true, signal });
    this.#surface.addEventListener("dragstart", refuse, { signal });
  }

  get gripped(): boolean {
    return this.#drag?.gripped === true;
  }

  /** Returns whether the drag is this engine's: the browser is then to leave it alone. */
  move(x: number, y: number, time: number, touch: boolean): boolean {
    const drag = this.#drag;
    if (!drag || drag.ours === false) return false;
    const { toward } = this.#options;
    const [main, cross] = vertical(toward) ? [y - drag.y, x - drag.x] : [x - drag.x, y - drag.y];
    const along = main * forward(toward);
    if (drag.ours === null) {
      if (Math.hypot(main, cross) < (touch ? 1 : slop)) return false;
      const scrolling =
        !drag.gripped && (along <= 0 || scrolls(drag.target, this.#surface, toward));
      drag.ours = Math.abs(main) > Math.abs(cross) && !scrolling;
      if (!drag.ours) return false;
      window.getSelection()?.removeAllRanges();
      this.#surface.dataset.dragging = "";
      const veil = this.#options.backdrop?.();
      if (veil) veil.dataset.dragging = "";
    }
    drag.samples = [
      ...drag.samples.filter((sample) => time - sample.time <= recent),
      { along, time },
    ];
    this.#show(along);
    return true;
  }

  // One to one with the pointer toward the edge, and only a little the other way.
  #show(along: number): void {
    const shown = along >= 0 ? along : -give * (1 - 1 / (-along / (give * 4) + 1));
    const offset = shown * forward(this.#options.toward);
    this.#surface.style.setProperty("--ui-drag-offset", `${String(Math.round(offset))}px`);
    const progress = Math.min(Math.max(along / Math.max(this.#size(), 1), 0), 1);
    this.#options.backdrop?.()?.style.setProperty("--ui-drag-progress", progress.toFixed(3));
  }

  end(time: number): void {
    const drag = this.#drag;
    const dragged = this.dragging;
    const size = this.#size();
    this.cancel();
    if (!drag || !dragged) return;
    const last = drag.samples.at(-1);
    if (last === undefined) return;
    // A drag that has rested has no recent move: it is judged by how far it went alone.
    const first = drag.samples.find((sample) => time - sample.time <= recent) ?? last;
    const span = last.time - first.time;
    const speed = span > 0 ? (last.along - first.along) / span : 0;
    const { along } = last;
    if (along > size * share || (along > 0 && speed > flick)) this.#options.dismiss();
  }

  #size(): number {
    const { offsetHeight, offsetWidth } = this.#surface;
    return vertical(this.#options.toward) ? offsetHeight : offsetWidth;
  }

  // The surface goes on from where it is: back to its place, or out, by its own transition.
  cancel(): void {
    this.#stop?.abort();
    this.#stop = null;
    this.#drag = null;
    const veil = this.#options.backdrop?.();
    for (const element of [this.#surface, veil]) {
      if (!element) continue;
      delete element.dataset.dragging;
      element.style.removeProperty("--ui-drag-offset");
      element.style.removeProperty("--ui-drag-progress");
    }
  }

  readonly #onKey = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !this.dragging) return;
    // The key cancels the drag and nothing else: the layer under the pointer stays open.
    event.preventDefault();
    event.stopImmediatePropagation();
    this.cancel();
  };
}

function refuse(event: Event): void {
  event.stopPropagation();
  event.preventDefault();
}

// The click that ends a drag is not a press on what was dragged.
function swallowClick(signal: AbortSignal): void {
  window.addEventListener("click", refuse, { capture: true, once: true, signal });
  setTimeout(() => {
    window.removeEventListener("click", refuse, { capture: true });
  });
}

// A mouse or a pen: from a grip, followed on the window so it goes on outside the surface.
function byPointer(node: HTMLElement, swipe: Swipe, signal: AbortSignal): void {
  let pointer: number | null = null;
  const up = (event: PointerEvent): void => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    const dragged = swipe.dragging;
    if (event.type === "pointerup") swipe.end(event.timeStamp);
    else swipe.cancel();
    if (dragged) swallowClick(signal);
  };
  node.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType === "touch" || event.button !== 0 || pointer !== null) return;
      swipe.begin(event.clientX, event.clientY, event.target);
      if (!swipe.gripped) {
        swipe.cancel();
        return;
      }
      pointer = event.pointerId;
    },
    { signal },
  );
  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerId !== pointer) return;
      const before = swipe.dragging;
      const ours = swipe.move(event.clientX, event.clientY, event.timeStamp, false);
      // Captured from here on, so that it goes on when the pointer leaves the window.
      if (ours && !before && node.isConnected) {
        try {
          node.setPointerCapture(event.pointerId);
        } catch {
          // A pointer that is not active any more: the window listeners still follow it.
        }
      }
    },
    { signal },
  );
  window.addEventListener("pointerup", up, { signal });
  window.addEventListener("pointercancel", up, { signal });
}

// A finger: judged at its first move, which is the last moment the browser can be told not to
// scroll.
function byTouch(node: HTMLElement, swipe: Swipe, signal: AbortSignal): void {
  let finger: number | null = null;
  node.addEventListener(
    "touchstart",
    (event) => {
      const [touch] = event.touches;
      // A second finger is a different gesture.
      if (event.touches.length !== 1 || touch === undefined) {
        finger = null;
        swipe.cancel();
        return;
      }
      finger = touch.identifier;
      swipe.begin(touch.clientX, touch.clientY, event.target);
    },
    { passive: true, signal },
  );
  node.addEventListener(
    "touchmove",
    (event) => {
      const touch = [...event.touches].find((one) => one.identifier === finger);
      if (!touch) return;
      const ours = swipe.move(touch.clientX, touch.clientY, event.timeStamp, true);
      if (ours && event.cancelable) event.preventDefault();
    },
    { passive: false, signal },
  );
  node.addEventListener(
    "touchend",
    (event) => {
      if (finger === null) return;
      finger = null;
      swipe.end(event.timeStamp);
    },
    { signal },
  );
  node.addEventListener(
    "touchcancel",
    () => {
      finger = null;
      swipe.cancel();
    },
    { signal },
  );
}

/**
 * Lets the surface it is attached to be swiped away. While it is dragged the surface has
 * `data-dragging` and `--ui-drag-offset`, the distance along the screen in pixels, and the
 * backdrop has `data-dragging` and `--ui-drag-progress`, from 0 to 1. Its recipe moves it by
 * the one and fades by the other, with no transition while dragged. Let go past a third of
 * its size, or in a flick, it is dismissed; otherwise, and when the close is refused, both
 * are taken away again and the surface's own transition settles it back.
 */
export function swipeToDismiss(options: SwipeOptions): Attachment<HTMLElement> {
  return (node) => {
    const swipe = new Swipe(node, options);
    const controller = new AbortController();
    byPointer(node, swipe, controller.signal);
    byTouch(node, swipe, controller.signal);
    return () => {
      swipe.cancel();
      controller.abort();
    };
  };
}
