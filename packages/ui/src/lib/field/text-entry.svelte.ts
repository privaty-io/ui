import { onMount, untrack } from "svelte";
import { announce } from "../announcer/announcer.js";
import { handleFormReset } from "./form-reset.svelte.js";
import { textTypedEarly } from "./target.js";

// What every control that holds typed text does with it: the value and its binding, change and
// commit, the length limit, text typed before hydration, and form reset. A control creates one
// `TextEntry` and wires its element's events to it.

type TextElement = HTMLInputElement | HTMLTextAreaElement;

export interface TextEntryOptions<Change extends string, Commit extends string> {
  /** The instance's generated id, and the id the consumer gave the element, if any. */
  uid: string;
  id: string | undefined;
  /** The `value` prop, and writing it. */
  value: () => string | undefined;
  set: (next: string) => void;
  /** The `defaultValue` prop. */
  defaultValue: () => string | undefined;
  /** The element that holds the text. */
  element: () => TextElement | null;
  /** The `maxlength` prop, and what is announced when the text reaches it. */
  maxlength?: () => number | undefined;
  limitReached?: () => string;
  /** The consumer's `onvaluechange` and `onvaluecommit`. */
  onchange: (value: string, reason: Change | "input") => void;
  oncommit: (value: string, reason: Commit) => void;
  /** Runs after a form reset has put the reset target back. */
  onreset?: () => void;
}

/**
 * Whether a `keydown` is an Enter that commits. The Enter that confirms a composition belongs to
 * the input method. WebKit reports it after the composition has ended, as key code 229.
 */
export function commitsWithEnter(event: KeyboardEvent): boolean {
  // oxlint-disable-next-line typescript/no-deprecated -- nothing else marks that Enter in WebKit
  return event.key === "Enter" && !event.isComposing && event.keyCode !== 229;
}

export class TextEntry<Change extends string = never, Commit extends string = string> {
  readonly #options: TextEntryOptions<Change, Commit>;
  // The text it mounted with: the reset target, unless `defaultValue` gives another.
  readonly #mounted: string;
  // What the text was when the user began to change it. `undefined`: nothing was changed since
  // the text last settled. A text that came through the prop is nobody's to report.
  #base: string | undefined;

  /** The text, with `undefined` read as empty. */
  readonly text = $derived.by(() => this.#options.value() ?? "");
  readonly filled = $derived.by(() => this.text !== "");
  /** Longer than the limit, which only text set from outside can be. */
  readonly tooLong = $derived.by(() => this.text.length > (this.#limit ?? Infinity));
  readonly atLimit = $derived.by(() => this.text.length >= (this.#limit ?? Infinity));

  /** Create it while the component initializes. */
  constructor(options: TextEntryOptions<Change, Commit>) {
    this.#options = options;
    this.#mounted = untrack(() => this.text);
    this.#keepEarlyText();
    handleFormReset({
      element: options.element,
      target: () => this.#resetTarget,
      apply: () => {
        options.set(this.#resetTarget);
        this.#base = undefined;
        options.onreset?.();
      },
    });
  }

  get #limit(): number | undefined {
    return this.#options.maxlength?.();
  }

  get #resetTarget(): string {
    return this.#options.defaultValue() ?? this.#mounted;
  }

  /**
   * The native `maxlength` attribute. It is there only while the text fits: text that is
   * already too long would turn the user's next edit into a constraint failure.
   */
  get maxlength(): number | undefined {
    return this.tooLong ? undefined : this.#limit;
  }

  // Text the user put into the server's markup before the page hydrated is theirs: typed early,
  // or put back by the browser after a reload. It is taken over here, while it can still be
  // read, and reported once the component is in place. A commit is owed for it like for any edit.
  #keepEarlyText(): void {
    const { uid, id, set, onchange } = this.#options;
    const early = textTypedEarly(uid, id ?? uid);
    if (early === undefined || early === this.#mounted) return;
    this.#base = this.#mounted;
    set(early);
    onMount(() => {
      onchange(early, "input");
    });
  }

  /** Writes text the user produced, and reports the change. */
  write(next: string, reason: Change | "input"): void {
    this.#base ??= this.text;
    this.#options.set(next);
    this.#options.onchange(next, reason);
    // The prop is the source of truth: a binding that refused or changed the write shows.
    const element = this.#options.element();
    const text = this.text;
    if (element && element.value !== text) {
      const caret = Math.min(element.selectionStart ?? text.length, text.length);
      element.value = text;
      element.setSelectionRange(caret, caret);
    }
  }

  /** For the element's `input` event. */
  edited(element: TextElement): void {
    const next = element.value;
    const reached = next.length >= (this.#limit ?? Infinity) && !this.atLimit;
    this.write(next, "input");
    const said = this.#options.limitReached?.();
    if (reached && said !== undefined) announce(said);
  }

  /**
   * For the element's `beforeinput` event. Text that is already too long has no native limit,
   * so nothing more is let in here until it fits.
   */
  guard(event: InputEvent): void {
    if (this.tooLong && event.inputType.startsWith("insert")) event.preventDefault();
  }

  /**
   * Reports the text as settled. Unless `always`, only when the user changed it and it differs
   * from what it was before.
   */
  commit(reason: Commit, always = false): void {
    const base = this.#base;
    this.#base = undefined;
    if (!always && (base === undefined || this.text === base)) return;
    this.#options.oncommit(this.text, reason);
  }
}
