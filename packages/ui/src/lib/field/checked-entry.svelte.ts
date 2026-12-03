import { onMount, untrack } from "svelte";
import { handleChoiceReset } from "./form-reset.svelte.js";
import { checkedEarly } from "./target.js";

// What a control built on one native checkbox does with its state: the prop and its binding,
// a press that is refused, a box toggled before hydration, and form reset. `Checkbox` and
// `Switch` each create one `CheckedEntry` and wire their input's events to it.

export interface CheckedEntryOptions {
  /** The instance's generated id, and the id the consumer gave the input, if any. */
  uid: string;
  id: string | undefined;
  /** The `checked` prop, and writing it. */
  checked: () => boolean | undefined;
  set: (next: boolean) => void;
  /** The `defaultChecked` prop. */
  defaultChecked: () => boolean | undefined;
  element: () => HTMLInputElement | null;
  /** Whether a press does nothing for now: read-only, or busy. */
  blocked: () => boolean;
  /** What the browser's toggle becomes. A checkbox in its mixed state always turns checked. */
  resolve?: (to: boolean) => boolean;
  /** The user toggled. `from` is what it was before. */
  onchange: (checked: boolean, from: boolean) => void;
}

export class CheckedEntry {
  readonly #options: CheckedEntryOptions;
  // The state it mounted with: the reset target, unless `defaultChecked` gives another.
  readonly #mounted: boolean;

  /** The state, with `undefined` read as off. */
  readonly on = $derived.by(() => this.#options.checked() ?? false);

  /** Create it while the component initializes. */
  constructor(options: CheckedEntryOptions) {
    this.#options = options;
    this.#mounted = untrack(() => this.on);
    this.#keepEarlyToggle();
    handleChoiceReset({
      inputs: () => {
        const element = options.element();
        return element ? [[element, this.#resetTarget]] : [];
      },
      apply: () => {
        this.restore(this.#resetTarget);
      },
    });
  }

  get #resetTarget(): boolean {
    return this.#options.defaultChecked() ?? this.#mounted;
  }

  // A box the user toggled in the server's markup, before the page hydrated, stays as they
  // left it. It is taken over here, while it can still be read, and reported once the
  // component is in place. No script was there to refuse the press on a box that takes none:
  // that one goes back to what it was.
  #keepEarlyToggle(): void {
    const { uid, id, set, onchange, blocked } = this.#options;
    const early = checkedEarly(uid, id ?? uid);
    if (early === undefined || early === this.#mounted) return;
    set(early);
    onMount(() => {
      if (blocked()) this.restore(this.#mounted);
      else onchange(early, this.#mounted);
    });
  }

  /** For the input's `click` event. A press that is cancelled there never toggles the box. */
  guard(event: MouseEvent): void {
    if (this.#options.blocked()) event.preventDefault();
  }

  /** For the input's `change` event: writes what the user did, and reports it. */
  toggled(element: HTMLInputElement): void {
    const from = this.on;
    const next = this.#options.resolve?.(element.checked) ?? element.checked;
    this.#options.set(next);
    this.#options.onchange(next, from);
    this.show();
  }

  /** Writes the state without reporting a change: a reset, a save that failed. */
  restore(to: boolean): void {
    this.#options.set(to);
    this.show();
  }

  /**
   * The prop is the source of truth. A native box flips the moment it is pressed, before a
   * binding can refuse the write, so the element is written back from the prop.
   */
  show(): void {
    const element = this.#options.element();
    if (element && element.checked !== this.on) element.checked = this.on;
  }
}
