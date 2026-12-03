// A finger that starts on a modal moves what scrolls under it, and never the page.
//
// The page is locked with `overflow: hidden`, and what scrolls in a modal holds its scrolling
// with `overscroll-behavior`. Neither is enough on a phone. With a keyboard up the page is
// taller than what is seen, and a finger moves it whatever its overflow says. And WebKit hands
// a drag on a scroller that has nothing to scroll on to the page, whatever its overscroll
// behavior says (https://bugs.webkit.org/show_bug.cgi?id=243452). So a drag is judged at its
// first move, the last moment a browser can be told not to scroll: it is let through when
// something under the finger can scroll the way the finger goes, and refused otherwise.

interface Start {
  x: number;
  y: number;
  target: Element | null;
}

function scrollsAlong(node: Element, vertical: boolean, toStart: boolean): boolean {
  if (node instanceof HTMLInputElement && node.type === "range") return true;
  const style = getComputedStyle(node);
  const overflow = vertical ? style.overflowY : style.overflowX;
  if (overflow !== "auto" && overflow !== "scroll") return false;
  // Sideways the page has nowhere to go, so the end of the scroller does not matter.
  if (!vertical) return node.scrollWidth > node.clientWidth;
  const room = node.scrollHeight - node.clientHeight;
  return toStart ? node.scrollTop > 0 : room - node.scrollTop > 1;
}

// Whether something from `target` up scrolls for a move of `dx`, `dy`. A fixed element ends
// the way up: what scrolls it is the page, not the box it is written in.
function scrollsFor(target: Element | null, dx: number, dy: number): boolean {
  const vertical = Math.abs(dy) >= Math.abs(dx);
  const { body, documentElement } = document;
  for (let node = target; node && node !== body && node !== documentElement;) {
    // A finger that goes down pulls the content down, toward its start.
    if (scrollsAlong(node, vertical, dy > 0)) return true;
    if (getComputedStyle(node).position === "fixed") return false;
    node = node.parentElement;
  }
  return false;
}

// Whether a drag from `target` adjusts a selection: on text that is selected, or in the field
// that holds a selected range. Refusing the move would take the handles out of the user's hand.
function adjustsSelection(target: Element | null): boolean {
  if (!target) return false;
  const selection = getSelection();
  if (selection && !selection.isCollapsed && selection.containsNode(target, true)) return true;
  const field = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
  if (!field || target !== document.activeElement) return false;
  return (target.selectionStart ?? 0) < (target.selectionEnd ?? 0);
}

/**
 * Keeps a finger from moving the page for as long as a modal is open. What scrolls inside the
 * modal, or in a layer above it, scrolls. Two fingers still zoom, and a selection can still be
 * adjusted. Returns what ends it.
 */
export function keepPageStill(): () => void {
  const controller = new AbortController();
  const { signal } = controller;
  let start: Start | null = null;
  // Null until the finger has moved.
  let refused: boolean | null = null;
  const onStart = (event: TouchEvent): void => {
    const [touch] = event.touches;
    const target = event.target instanceof Element ? event.target : null;
    refused = null;
    // A second finger is a different gesture, and zooming stays the user's.
    const taken = event.touches.length === 1 && !adjustsSelection(target);
    start = taken ? { x: touch.clientX, y: touch.clientY, target } : null;
  };
  const onMove = (event: TouchEvent): void => {
    const [touch] = event.touches;
    if (!start || event.touches.length !== 1) return;
    refused ??= !scrollsFor(start.target, touch.clientX - start.x, touch.clientY - start.y);
    if (refused && event.cancelable) event.preventDefault();
  };
  document.addEventListener("touchstart", onStart, { capture: true, passive: true, signal });
  document.addEventListener("touchmove", onMove, { passive: false, signal });
  return () => {
    controller.abort();
  };
}
