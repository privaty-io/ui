import { untrack } from "svelte";
import { announce } from "../announcer/announcer.js";

// The busy state of everything that is a button: `Button`, `IconButton`, `ToggleButton`. It is
// busy while `loading` is set and while a promise its click handler returned is pending.

interface BusyOptions {
  /** The `loading` prop. */
  loading: () => boolean | undefined;
  /** The button, for its name and for the spinner delay in effect where it stands. */
  element: () => HTMLElement | null | undefined;
  /** What is announced after the button's name: `labels.button.loading`. */
  label: () => string;
}

const fallbackDelay = 150;

function spinnerDelay(element: HTMLElement | null | undefined): number {
  if (!element) return fallbackDelay;
  const value = getComputedStyle(element).getPropertyValue("--ui-delay-spinner").trim();
  const match = /^([\d.]+)(ms|s)?$/u.exec(value);
  if (!match) return fallbackDelay;
  return Number(match[1]) * (match[2] === "s" ? 1000 : 1);
}

function nameOf(element: HTMLElement | null | undefined): string {
  return element?.getAttribute("aria-label") ?? element?.textContent.trim() ?? "";
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    "then" in value &&
    typeof value.then === "function"
  );
}

export class Busy {
  readonly #options: BusyOptions;
  #pending = $state(0);
  // Whether it has been busy for longer than the spinner delay.
  #waited = $state(false);

  /** Create it while the component initializes. */
  constructor(options: BusyOptions) {
    this.#options = options;
    $effect(() => {
      const timer = this.active
        ? setTimeout(
            () => {
              this.#waited = true;
              const name = nameOf(options.element());
              const label = options.label();
              announce(name ? `${name}: ${label}` : label);
            },
            spinnerDelay(untrack(options.element)),
          )
        : undefined;
      return () => {
        clearTimeout(timer);
        this.#waited = false;
      };
    });
  }

  /** Whether activation is ignored. True from the first moment of a pending action. */
  get active(): boolean {
    return this.#options.loading() === true || this.#pending > 0;
  }

  /** Whether the spinner shows: at once for `loading`, after the delay for a pending action. */
  get spinner(): boolean {
    return this.#options.loading() === true || (this.#pending > 0 && this.#waited);
  }

  /**
   * The button's click handler. Runs the consumer's `handler` unless the button is busy, and
   * returns whether it ran. A promise the handler returns keeps the button busy until it settles.
   */
  click<Event extends MouseEvent>(
    event: Event,
    handler: ((event: Event) => unknown) | null | undefined,
  ): boolean {
    if (this.active) {
      // What a disabled button does with a click: nothing, for anyone.
      event.preventDefault();
      event.stopPropagation();
      return false;
    }
    const result = handler?.(event);
    if (isThenable(result)) {
      this.#pending += 1;
      // `finally` passes a rejection on, so it still reaches the page as an unhandled one.
      void Promise.resolve(result).finally(() => {
        this.#pending -= 1;
      });
    }
    return true;
  }
}
