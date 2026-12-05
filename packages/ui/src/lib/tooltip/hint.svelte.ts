import { focusIsMoved } from "../focus-scope/focus.js";
import { hintShowing, showHint } from "../layers/stack.js";
import type { TooltipCloseReason } from "./types.js";

// When a tooltip shows: after the pointer has rested on its trigger, at once on keyboard focus,
// and for as long as either holds. Both forms of the tooltip are this, on one element.

// While one tooltip shows and for a moment after it has closed, the next opens without delay:
// sweeping along a toolbar shows each hint at once.
const grace = 300;
let lastClosed = Number.NEGATIVE_INFINITY;

export interface HintOptions {
  /** The trigger, once it is in the page. */
  target: () => HTMLElement | null;
  open: () => boolean;
  /** Writes the bindable state. */
  write: (open: boolean) => void;
  disabled: () => boolean;
  /**
   * Whether the target is something that is pressed. Text that is only read says no, and no
   * click is listened for on it: NVDA calls whatever listens for one "clickable".
   */
  pressable?: () => boolean;
  openDelay: () => number;
  closeDelay: () => number;
  onopenchange: () => ((open: boolean, detail: { reason: TooltipCloseReason }) => void) | undefined;
}

export class Hint {
  readonly #options: HintOptions;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #hovered = false;
  // A press sends the tooltip away until the pointer has left and come back.
  #pressed = false;

  /** Create it while the component initializes. */
  constructor(options: HintOptions) {
    this.#options = options;
    $effect((): (() => void) | undefined => {
      const node = options.target();
      if (!node) return undefined;
      return this.#watch(node);
    });
    $effect((): (() => void) | undefined => {
      const node = options.target();
      if (!options.open()) return undefined;
      const hide = showHint({
        target: options.target,
        close: (reason) => {
          this.request(false, reason);
        },
      });
      // Watched only while it shows: a page can hold hundreds of triggers.
      const changes = new MutationObserver(() => {
        if (node?.matches(":disabled") === true || !this.#allowed()) this.request(false, null);
      });
      if (node) {
        changes.observe(node, { attributes: true, attributeFilter: ["disabled", "aria-expanded"] });
      }
      return () => {
        hide();
        changes.disconnect();
        lastClosed = performance.now();
      };
    });
  }

  /** A change the user caused. Without a reason nothing is reported. */
  request(open: boolean, reason: TooltipCloseReason | null): void {
    clearTimeout(this.#timer);
    const options = this.#options;
    if (options.open() === open || (open && !this.#allowed())) return;
    options.write(open);
    if (options.open() === open && reason !== null) options.onopenchange()?.(open, { reason });
  }

  /** For the bubble: the pointer may rest on it. */
  enter = (): void => {
    clearTimeout(this.#timer);
  };

  leave = (): void => {
    this.#drift();
  };

  // Not while another overlay that was opened from the same trigger is open.
  #allowed(): boolean {
    const node = this.#options.target();
    return !this.#options.disabled() && node?.getAttribute("aria-expanded") !== "true";
  }

  #later(open: boolean, reason: TooltipCloseReason, delay: number): void {
    clearTimeout(this.#timer);
    if (delay <= 0) this.request(open, reason);
    else {
      this.#timer = setTimeout(() => {
        this.request(open, reason);
      }, delay);
    }
  }

  // The pointer has left. The tooltip stays for a trigger that the keyboard is on.
  #drift(): void {
    if (this.#options.target()?.matches(":focus-visible") === true) return;
    this.#later(false, "hover", this.#options.closeDelay());
  }

  #watch(node: HTMLElement): () => void {
    const controller = new AbortController();
    this.#watchPointer(node, controller.signal);
    this.#watchKeyboard(node, controller.signal);
    return () => {
      controller.abort();
      this.#hovered = false;
      this.#pressed = false;
      // The trigger has gone, and its tooltip with it.
      this.request(false, null);
    };
  }

  #watchPointer(node: HTMLElement, signal: AbortSignal): void {
    const enter = (event: PointerEvent): void => {
      // Never on touch: a hint that needs a hover must not be the only way to something.
      if (event.pointerType === "touch") return;
      this.#hovered = true;
      if (this.#pressed) return;
      const soon = hintShowing() || performance.now() - lastClosed < grace;
      this.#later(true, "hover", soon ? 0 : this.#options.openDelay());
    };
    const leave = (): void => {
      this.#hovered = false;
      this.#pressed = false;
      this.#drift();
    };
    const press = (): void => {
      this.#pressed = true;
      this.request(false, "trigger");
    };
    node.addEventListener("pointerenter", enter, { signal });
    node.addEventListener("pointerleave", leave, { signal });
    node.addEventListener("pointerdown", press, { signal });
  }

  #watchKeyboard(node: HTMLElement, signal: AbortSignal): void {
    const activate = (event: Event): void => {
      const key = event instanceof KeyboardEvent ? event.key : "Enter";
      if (key === "Enter" || key === " ") this.request(false, "trigger");
    };
    // Focus the keyboard brought: not focus a press caused, and not focus that a closing
    // layer handed back.
    const focus = (): void => {
      if (node.matches(":focus-visible") && !focusIsMoved()) this.request(true, "focus");
    };
    const blur = (): void => {
      if (!this.#hovered || this.#pressed) this.request(false, "focus");
    };
    if (this.#options.pressable?.() !== false) {
      node.addEventListener("click", activate, { signal });
      node.addEventListener("keydown", activate, { signal });
    }
    node.addEventListener("focus", focus, { signal });
    node.addEventListener("blur", blur, { signal });
  }
}
