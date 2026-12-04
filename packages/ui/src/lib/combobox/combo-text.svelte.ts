import { onMount, untrack } from "svelte";
import { announce } from "../announcer/announcer.js";
import type { CollectionItem } from "../collection/options.js";
import type { OptionItem, OptionValue } from "../collection/types.js";
import { handleFormReset } from "../field/form-reset.svelte.js";
import { textTypedEarly } from "../field/target.js";
import type { ComboOptions } from "./combo-options.js";
import { settleText } from "./settle.js";
import type { ComboboxQueryReason } from "./types.js";

// The two pieces of state of a `Combobox`: the text that is typed, and the value that is
// settled. The field shows the label of its value until the user types; what they typed
// becomes a value, or gives way to the label again, when they are done with it.

export class ComboText<V extends OptionValue, O extends OptionItem<OptionValue>> {
  readonly #options: ComboOptions<V, O>;
  // What the field shows while nothing has been typed: the label of its value.
  #resting: string;
  // The value as it was last seen: one that differs was set from outside.
  #seen: V | null;
  /** Whether the field started with text the user typed before the page hydrated. */
  readonly early: boolean;

  /** Create it while the component initializes. */
  constructor(options: ComboOptions<V, O>) {
    this.#options = options;
    this.#seen = untrack(options.value);
    this.#resting = untrack(() => this.#textOf(this.#seen));
    this.early = this.#start();
    // A value from outside shows as its label, and so does one whose option has only now
    // come. An option that is gone takes nothing away: the options may come per query.
    $effect.pre(() => {
      const value = options.value();
      const text = this.#textOf(value);
      untrack(() => {
        const outside = value !== this.#seen;
        this.#seen = value;
        const untouched = options.query() === this.#resting && text !== "";
        if (text !== this.#resting && (outside || untouched)) this.#show(value);
      });
    });
    handleFormReset({
      element: options.input,
      target: () => this.#textOf(options.resetTarget()),
      apply: () => {
        this.#show(options.resetTarget());
      },
    });
  }

  // What the field shows for a value: the label of its option, or the value itself where any
  // text can be one.
  #textOf(value: V | null): string {
    const options = this.#options;
    const item = options.collection().items.find((entry) => entry.key === value);
    if (item) return item.text;
    return options.freeText() && value !== null ? String(value) : "";
  }

  // A server renders the label of the value. Text the user put there before the page hydrated
  // is theirs, and is settled like any other when they leave.
  #start(): boolean {
    const { uid, id, query, writeQuery, onquerychange } = this.#options;
    if (this.#seen !== null) writeQuery(this.#resting);
    const early = textTypedEarly(uid, untrack(id));
    if (early === undefined || early === untrack(query)) return false;
    writeQuery(early);
    onMount(() => {
      onquerychange()?.(early, { reason: "input" });
    });
    return true;
  }

  // The value, and the field showing it, with nothing said to anyone.
  #show(value: V | null): void {
    const options = this.#options;
    if (options.value() !== value) options.set(value);
    this.#seen = value;
    this.#resting = this.#textOf(value);
    options.writeQuery(this.#resting);
  }

  // With `freeText` the values are strings, and what was typed is one of them.
  #isValue(text: unknown): text is V {
    return typeof text === "string";
  }

  // The value the user settled on, and the text that shows it.
  #settleOn(value: V | null, item: CollectionItem<V, O> | null, text: string): void {
    this.#options.commit(value, item);
    this.#resting = text;
    this.write(text, value === null ? "clear" : "select");
  }

  /** Writes the text for something the user did, and reports it where it differs. */
  write(text: string, reason: ComboboxQueryReason): void {
    const options = this.#options;
    if (text === options.query()) return;
    options.writeQuery(text);
    options.onquerychange()?.(text, { reason });
  }

  /** An option was chosen: it is the value, and its label the text. */
  take(item: CollectionItem<V, O>): void {
    this.#settleOn(item.key, item, item.text);
  }

  /** No value, and an empty field. */
  empty(): void {
    this.#settleOn(null, null, "");
  }

  /** The user is done with the text: see `settleText`. */
  settle(): void {
    const options = this.#options;
    const rules = { freeText: options.freeText(), clearable: options.clearable() };
    const result = settleText(options.query(), this.#resting, options.collection().items, rules);
    if (result.to === "option") {
      this.take(result.item);
    } else if (result.to === "empty") {
      this.empty();
    } else if (result.to === "text" && this.#isValue(result.text)) {
      this.#settleOn(result.text, null, result.text);
    } else if (result.to === "restore") {
      this.write(this.#resting, "restore");
      announce(options.restored()(this.#resting));
    }
  }
}
