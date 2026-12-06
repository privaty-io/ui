import { onMount, untrack } from "svelte";
import { announce } from "../announcer/announcer.js";
import { handleFormReset } from "../field/form-reset.svelte.js";
import { textTypedEarly } from "../field/target.js";
import {
  formatNumber,
  type FormatNumberOptions,
  type NumberSymbols,
  numberSymbols,
  parseNumber,
} from "../formatting/number.js";
import { clamp, type StepOptions, stepped } from "./stepping.js";
import type { NumberInputChangeDetail, NumberInputCommitDetail } from "./types.js";

// The number of a `NumberInput` and the text it is typed as. While the user types, the text is
// theirs and the number follows it, unclamped. When the value settles (Enter, blur, the end of
// a stepper press) it is clamped and rounded, and the text is written by the format again.

export interface NumberEntryOptions {
  /** The instance's generated id, and the id the consumer gave the input, if any. */
  uid: string;
  id: string | undefined;
  /** The `value` prop, and writing it. */
  value: () => number | null | undefined;
  set: (next: number | null) => void;
  /** The `defaultValue` prop. */
  defaultValue: () => number | null | undefined;
  /** The visible input. */
  element: () => HTMLInputElement | null;
  /** The format with its locale, and the limits with the step. */
  format: () => FormatNumberOptions;
  limits: () => StepOptions;
  /** Whether the number can be changed at all: neither disabled nor read-only. */
  editable: () => boolean;
  /** What is announced when a typed number was replaced: `labels.numberInput.corrected`. */
  corrected: (text: string) => string;
  /** The consumer's `onvaluechange` and `onvaluecommit`. */
  onchange: (value: number | null, reason: NumberInputChangeDetail["reason"]) => void;
  oncommit: (value: number | null, reason: NumberInputCommitDetail["reason"]) => void;
}

const pasted = new Set(["insertFromPaste", "insertFromDrop", "insertFromYank"]);

export class NumberEntry {
  readonly #options: NumberEntryOptions;
  // The value it mounted with: the reset target, unless `defaultValue` gives another.
  readonly #mounted: number | null;
  // What this component last wrote or was given. A value that differs came from outside.
  #seen: number | null;
  // What the value was when the user began to change it. A value that came through the prop
  // is nobody's to report.
  #base: number | null = null;
  // Whether the user typed or stepped since the value last settled. An untouched value is
  // never clamped or rounded: tabbing through a field changes nothing.
  #touched = false;
  // The user's text, from the first edit until the value settles.
  #draft = $state<string | null>(null);

  /** The number, with `undefined` read as none. */
  readonly value = $derived.by(() => this.#options.value() ?? null);
  /** The number as the format writes it. Empty for none. */
  readonly formatted = $derived.by(() => formatNumber(this.value, this.#options.format()));
  /** What the input shows. */
  readonly text = $derived.by(() => this.#draft ?? this.formatted);
  readonly symbols = $derived.by((): NumberSymbols => numberSymbols(this.#options.format()));
  /** Every character that can be part of a number in this format and within these limits. */
  readonly typeable = $derived.by(() => this.#typeable());

  /** Create it while the component initializes. */
  constructor(options: NumberEntryOptions) {
    this.#options = options;
    this.#mounted = untrack(() => this.value);
    this.#seen = this.#mounted;
    this.#keepEarlyText();
    // The prop is the source of truth: when it changes from outside, the user's text gives way.
    $effect.pre(() => {
      if (Object.is(this.value, this.#seen)) return;
      this.#seen = this.value;
      this.#draft = null;
    });
    handleFormReset({
      element: options.element,
      target: () => formatNumber(this.#resetTarget, options.format()),
      apply: () => {
        this.#write(this.#resetTarget);
        this.#draft = null;
        this.#touched = false;
      },
    });
  }

  get #resetTarget(): number | null {
    const target = this.#options.defaultValue();
    return target === undefined ? this.#mounted : target;
  }

  #typeable(): Set<string> {
    const { symbols } = this;
    const { min } = this.#options.limits();
    const characters = new Set([...symbols.digits, symbols.group]);
    for (const character of "0123456789 \u00A0\u202F") characters.add(character);
    for (const affix of symbols.affixes) {
      for (const character of affix + affix.toLocaleUpperCase()) characters.add(character);
    }
    // Both separators: a keypad may have only the one the locale does not use.
    if (symbols.fraction)
      for (const separator of [symbols.decimal, ".", ","]) characters.add(separator);
    if (symbols.group === "") for (const mark of "'’") characters.add(mark);
    if (min === undefined || min < 0) for (const sign of symbols.minus) characters.add(sign);
    if (symbols.accounting) for (const bracket of "()") characters.add(bracket);
    characters.delete("");
    return characters;
  }

  // The number a text stands for. `undefined` for text that is not one (yet).
  #read(text: string): number | null | undefined {
    if (text.trim() === "") return null;
    return parseNumber(text, this.#options.format()) ?? undefined;
  }

  // Sets the value without telling anyone, and returns whether the binding took it as it was.
  #write(next: number | null): boolean {
    this.#seen = next;
    this.#options.set(next);
    if (Object.is(this.value, next)) return true;
    // A binding that changed what was written is the truth, and it shows.
    this.#seen = this.value;
    this.#draft = null;
    return false;
  }

  #change(next: number | null, reason: NumberInputChangeDetail["reason"]): void {
    if (Object.is(next, this.value)) return;
    this.#write(next);
    this.#options.onchange(next, reason);
  }

  // Text the user put into the server's markup before the page hydrated is theirs, and is read
  // the way this locale writes numbers. What the server wrote is never read back: a server that
  // was given no locale may have written the number another way, and its text goes.
  #keepEarlyText(): void {
    const { uid, id, onchange } = this.#options;
    const early = textTypedEarly(uid, id ?? uid);
    if (early === undefined) return;
    this.#draft = early;
    this.#touch();
    const typed = untrack(() => this.#read(early));
    if (typed === undefined || Object.is(typed, this.#mounted)) return;
    this.#write(typed);
    onMount(() => {
      onchange(typed, "input");
    });
  }

  // The user begins to change the value: from here on there is something to settle.
  #touch(): void {
    if (!this.#touched) this.#base = this.value;
    this.#touched = true;
  }

  /** For the input's `input` event. A complete number is written as it stands. */
  edited(element: HTMLInputElement): void {
    this.#draft = element.value;
    this.#touch();
    const typed = this.#read(element.value);
    if (typed !== undefined) this.#change(typed, "input");
  }

  /**
   * For the input's `beforeinput` event. What is typed has to be characters a number is written
   * with; what is pasted or dropped has to be a number as a whole.
   */
  guard(event: InputEvent): void {
    if (!event.inputType.startsWith("insert") || event.isComposing) return;
    const data = event.data ?? event.dataTransfer?.getData("text/plain");
    if (data === undefined || data === null) return;
    const fits = pasted.has(event.inputType)
      ? this.#read(data) !== undefined
      : Array.from(data).every((character) => this.typeable.has(character));
    if (!fits) event.preventDefault();
  }

  /**
   * The value settles: on Enter, on blur, and when a stepper press ends. What the user typed or
   * stepped to is clamped and rounded to what the format shows, and the text is the format's
   * again. Text that is no number gives way to the last number there was.
   */
  settle(reason: NumberInputCommitDetail["reason"]): void {
    if (!this.#touched) return;
    this.#touched = false;
    const typed = this.#draft === null ? this.value : (this.#read(this.#draft) ?? this.value);
    const format = this.#options.format();
    let next = typed;
    if (typed !== null) {
      const within = clamp(typed, this.#options.limits());
      next = parseNumber(formatNumber(within, format), format) ?? within;
    }
    this.#draft = null;
    this.#change(next, "commit");
    // What the user typed was replaced, so they are told.
    if (!Object.is(next, typed)) announce(this.#options.corrected(formatNumber(next, format)));
    if (!Object.is(this.value, this.#base)) this.#options.oncommit(this.value, reason);
  }

  /** Whether a step in this direction would move the value. */
  canStep(direction: 1 | -1): boolean {
    return this.#options.editable() && this.hasRoom(direction);
  }

  /** Whether the limits leave room in this direction. What a stepper looks by. */
  hasRoom(direction: 1 | -1): boolean {
    const { min, max } = this.#options.limits();
    if (this.value === null) return true;
    return direction > 0
      ? max === undefined || this.value < max
      : min === undefined || this.value > min;
  }

  /** Moves the value by `amount`, onto the step grid. The text is written by the format again. */
  step(direction: 1 | -1, amount: number): void {
    if (!this.#options.editable()) return;
    const from = this.#draft === null ? this.value : (this.#read(this.#draft) ?? this.value);
    const next = stepped(from, direction, amount, this.#options.limits());
    this.#draft = null;
    this.#touch();
    this.#change(next, "step");
  }
}
