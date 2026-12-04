import { flushSync } from "svelte";
import { on } from "svelte/events";

// Noticing that the user has left a control as a whole: its box with the buttons in it, and
// for a chooser its list and the footer of that list. Focus going from one of them to another
// is not leaving. What a control does with text that was typed and not taken, it does then.

export interface LeavingOptions {
  root: () => HTMLElement | null;
  /** The parts of the control that hold its own buttons: the box, and the popup. */
  own: () => (Element | null)[];
  /** The user has left. */
  settle: () => void;
  /**
   * For a control whose box may change size as it settles (a tag is added, and wraps). Left
   * by a press, it settles when the press ends: a button that moved from under the pointer
   * while it was down would not be clicked. It is still before the click, so a form that the
   * button submits has what was settled.
   */
  resizes?: boolean;
}

// A press is a pointer that is down, or a mouse button. A finger has been lifted by the time
// its tap is made into mouse events, and the first of those is what takes focus away.
function watchPresses(begin: (target: EventTarget | null) => void, end: () => void) {
  let down = false;
  const start = (event: Event): void => {
    begin(event.target);
    down = true;
  };
  const finish = (): void => {
    down = false;
    end();
  };
  const capture = { capture: true };
  const stops = [
    on(window, "pointerdown", start, capture),
    on(window, "pointerup", finish, capture),
    on(window, "pointercancel", finish, capture),
    on(window, "mousedown", start, capture),
    on(window, "mouseup", finish, capture),
  ];
  return {
    down: () => down,
    stop: (): void => {
      for (const stop of stops) stop();
    },
  };
}

function watch(root: HTMLElement, options: LeavingOptions): () => void {
  // A press on a part of the control's own takes focus from the field without giving it to
  // anything, in Safari. That is not leaving.
  let own = false;
  // The control was left while a press was on its way, and settles as that ends.
  let waiting = false;
  const late = (): void => {
    if (!waiting) return;
    waiting = false;
    if (root.contains(document.activeElement)) return;
    options.settle();
    // The click comes in this same turn, and may submit a form.
    flushSync();
  };
  const press = watchPresses(
    (target) => {
      // A press that never ended here: the pointer was let go outside the window.
      late();
      own = target instanceof Node && options.own().some((part) => part?.contains(target) === true);
    },
    () => {
      own = false;
      late();
    },
  );
  const stop = on(root, "focusout", ({ relatedTarget: next }) => {
    if (next instanceof Node && root.contains(next)) return;
    // Focus that only went away, for such a press or with the window, has not left.
    if (next === null && (own || !document.hasFocus())) return;
    if (options.resizes === true && press.down()) waiting = true;
    else options.settle();
  });
  return () => {
    press.stop();
    stop();
  };
}

/** Call it while the component initializes. */
export function watchLeaving(options: LeavingOptions): void {
  $effect((): (() => void) | undefined => {
    const root = options.root();
    return root ? watch(root, options) : undefined;
  });
}
