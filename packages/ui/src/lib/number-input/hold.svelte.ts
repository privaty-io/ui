// A press on a stepper button: one step at once, then, held, more of them, faster and faster.

const firstDelay = 400;
const firstInterval = 120;
const shortestInterval = 30;

export interface HoldOptions {
  /** One step. */
  step: (direction: 1 | -1) => void;
  /** Whether another step in that direction would move the value. */
  canStep: (direction: 1 | -1) => boolean;
  /** The press is over: the value settles. */
  done: () => void;
}

export class Hold {
  readonly #options: HoldOptions;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #holding = false;
  // A press that the pointer events handled. Its click is not another step.
  #handled = false;

  /** Create it while the component initializes. */
  constructor(options: HoldOptions) {
    this.#options = options;
    $effect(() => () => {
      clearTimeout(this.#timer);
    });
  }

  /** For `pointerdown` on a stepper. */
  press(event: PointerEvent, direction: 1 | -1): void {
    if (event.button !== 0 || !this.#options.canStep(direction)) return;
    this.#handled = true;
    this.#holding = true;
    this.#options.step(direction);
    let interval = firstInterval;
    const again = (): void => {
      // At a limit the repeat stops. The value settles when the press ends.
      if (!this.#options.canStep(direction)) return;
      this.#options.step(direction);
      interval = Math.max(shortestInterval, interval * 0.85);
      this.#timer = setTimeout(again, interval);
    };
    this.#timer = setTimeout(again, firstDelay);
  }

  /** For `pointerup`, `pointerleave` and `pointercancel` on a stepper. */
  release(): void {
    clearTimeout(this.#timer);
    if (!this.#holding) return;
    this.#holding = false;
    this.#options.done();
    // The click of this press comes before any timer. Later clicks are not this press's.
    setTimeout(() => {
      this.#handled = false;
    });
  }

  /** For `click` on a stepper: a press that came without a pointer, from assistive technology. */
  click(direction: 1 | -1): void {
    if (this.#handled) {
      this.#handled = false;
      return;
    }
    if (!this.#options.canStep(direction)) return;
    this.#options.step(direction);
    this.#options.done();
  }
}
