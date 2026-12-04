import { on } from "svelte/events";
import { announce } from "../announcer/announcer.js";
import { typesCharacter } from "../collection/typeahead.js";
import type { UiLabels } from "../config/labels.js";
import { handleFormReset } from "../field/form-reset.svelte.js";
import { watchLeaving } from "../field/leaving.svelte.js";
import { textTypedEarly } from "../field/target.js";
import { focusQuietly, watchModality } from "../focus-scope/focus.js";
import { piecesOf, type Refusal, type TagRules, take } from "./pieces.js";
import type { TagsInputAction, TagsInputRejectDetail } from "./types.js";

// What a TagsInput does with what is typed. The text in its input is a draft: it is no part of
// the value until it becomes a tag, by Enter, by a separator, by a paste, or when the control
// is left. What may not be a tag stays in the input, and the user is told why.

export interface TagsEntryOptions {
  uid: string;
  id: string | undefined;
  value: () => readonly string[];
  /** Writes the list as the user changed it, and reports it. */
  write: (next: string[], action: TagsInputAction, tags: string[]) => void;
  /** Puts the list back for a form reset. Nothing is reported. */
  reset: () => void;
  /** Whether tags can be added and removed: not while it is read-only or disabled. */
  usable: () => boolean;
  separators: () => readonly string[];
  rules: () => TagRules;
  onreject: () => ((text: string, detail: TagsInputRejectDetail) => void) | undefined;
  labels: () => UiLabels["tagsInput"];
  input: () => HTMLInputElement | null;
  root: () => HTMLElement | null;
}

const boxOf = (root: HTMLElement | null): Element | null =>
  root?.querySelector('[data-ui="tags-input.control"]') ?? null;

export class TagsEntry {
  /** What is being typed. */
  draft = $state("");
  /** Why the last text was not taken, until the draft or the tags are edited. */
  refusal = $state.raw<Refusal | null>(null);
  readonly #options: TagsEntryOptions;

  /** Create it while the component initializes. */
  constructor(options: TagsEntryOptions) {
    this.#options = options;
    // Typed before the page was alive: it is the user's, and a draft like any other.
    this.draft = textTypedEarly(options.uid, options.id ?? options.uid) ?? "";
    handleFormReset({
      element: options.input,
      target: () => "",
      apply: () => {
        options.reset();
        this.draft = "";
        this.refusal = null;
      },
    });
    // A draft is never left out of a form without a word: it becomes a tag when the control is
    // left. Focus on one of its tags, or a press on one of its buttons, has not left it.
    watchLeaving({
      root: options.root,
      own: () => [boxOf(options.root())],
      settle: this.add,
      // A tag that is added may wrap, and the box is a line taller.
      resizes: true,
    });
    this.#keepFocus();
  }

  // A press on the box goes to the input: on an empty part of it, and on a tag. A tag's button
  // takes its press and no focus, so the input goes on taking text.
  #keepFocus(): void {
    const options = this.#options;
    $effect((): (() => void) | undefined => {
      const root = options.root();
      if (!root) return undefined;
      // Focus that goes to a tag for a key shows its ring: no layer has to have opened first.
      watchModality();
      return on(root, "mousedown", (event) => {
        const { target } = event;
        const input = options.input();
        if (!(target instanceof Element) || !input || target === input) return;
        if (boxOf(root)?.contains(target) !== true) return;
        const pressed = target.closest("a, button, input, select, textarea");
        // What the consumer put into the box keeps its press as it is.
        if (pressed && !pressed.matches('[data-ui="tag.remove"]')) return;
        event.preventDefault();
        if (!pressed) focusQuietly(input);
      });
    });
  }

  // The remove buttons of the tags, which is where focus is when it is on a tag.
  get #stops(): HTMLElement[] {
    const root = this.#options.root();
    return root ? [...root.querySelectorAll<HTMLElement>('[data-ui="tag.remove"]')] : [];
  }

  // Every piece of the text that may be a tag becomes one. The rest stays in the input.
  #take(text: string): void {
    const options = this.#options;
    const separators = options.separators();
    const taken = take(options.value(), piecesOf(text, separators), options.rules());
    this.draft = taken.refused.map((refused) => refused.text).join(separators.at(0) ?? ",");
    this.refusal = taken.refused.at(0) ?? null;
    const first = taken.added.at(0);
    if (first !== undefined) {
      options.write(taken.value, "add", taken.added);
      const labels = options.labels();
      const several = taken.added.length > 1;
      announce(several ? labels.addedCount(taken.added.length) : labels.added(first));
    }
    for (const { text: refused, reason } of taken.refused) {
      options.onreject()?.(refused, { reason });
    }
  }

  /** The draft becomes a tag, or tags. */
  add = (): void => {
    if (this.draft !== "" && this.#options.usable()) this.#take(this.draft);
  };

  /** For `input` on the field. */
  edited(text: string): void {
    const separators = this.#options.separators();
    this.refusal = null;
    // A keyboard that composes inserts a separator without asking first. One that was left in
    // the draft with text that was refused ends nothing.
    const ended = piecesOf(text, separators).length > piecesOf(this.draft, separators).length;
    if (ended) this.#take(text);
    else this.draft = text;
  }

  /** For `beforeinput` on the field: a separator ends the tag, and is not typed. */
  guard(event: InputEvent): void {
    if (event.inputType !== "insertText" || event.data === null) return;
    if (!this.#options.separators().includes(event.data)) return;
    event.preventDefault();
    this.refusal = null;
    this.add();
  }

  /** For `paste` on the field: what is pasted becomes tags, with what the draft holds. */
  pasted(event: ClipboardEvent): void {
    const input = this.#options.input();
    const text = event.clipboardData?.getData("text/plain") ?? "";
    if (!input || text === "" || !this.#options.usable()) return;
    event.preventDefault();
    const { value } = input;
    const start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? value.length;
    this.#take(value.slice(0, start) + text + value.slice(end));
  }

  /** Removes the tag at `index`. Focus that was on a tag goes to the input. */
  remove = (index: number): void => {
    const options = this.#options;
    const current = options.value();
    const tag = current.at(index);
    if (tag === undefined || !options.usable()) return;
    const onTag = this.#stops.some((stop) => stop === document.activeElement);
    options.write(
      current.filter((_, at) => at !== index),
      "remove",
      [tag],
    );
    this.refusal = null;
    announce(options.labels().removed(tag));
    const input = options.input();
    if (onTag && input) focusQuietly(input);
  };

  /** Removes every tag. Focus goes to the input. */
  clear = (): void => {
    const options = this.#options;
    const current = options.value();
    if (current.length === 0 || !options.usable()) return;
    options.write([], "clear", [...current]);
    this.refusal = null;
    announce(options.labels().cleared);
    options.input()?.focus();
  };

  // The key that goes toward the tags, which stand before the input.
  #back(): string {
    const root = this.#options.root();
    return root && getComputedStyle(root).direction === "rtl" ? "ArrowRight" : "ArrowLeft";
  }

  /** For `keydown` on the field. */
  key(event: KeyboardEvent): void {
    const input = this.#options.input();
    if (!input || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    const { key } = event;
    if ((key === "Enter" || key === "Escape") && this.draft !== "") {
      // Enter is not the form's while there is a draft, and Escape not a dialog's.
      event.preventDefault();
      this.refusal = null;
      if (key === "Enter") this.add();
      else this.draft = "";
    } else if (key === "Backspace" && input.value === "") {
      this.remove(this.#options.value().length - 1);
    } else if (key === this.#back() && !event.shiftKey && input.selectionEnd === 0) {
      const last = this.#stops.at(-1);
      if (!last) return;
      event.preventDefault();
      focusQuietly(last);
    }
  }

  /** For `keydown` on the list of tags: focus is on a tag, which is on its remove button. */
  tagKey = (event: KeyboardEvent): void => {
    const input = this.#options.input();
    const stops = this.#stops;
    const index = stops.findIndex((stop) => stop === event.target);
    if (!input || index === -1 || event.ctrlKey || event.metaKey || event.altKey) return;
    const back = this.#back();
    const forward = back === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
    const targets: Record<string, HTMLElement | undefined> = {
      [back]: stops.at(Math.max(index - 1, 0)),
      [forward]: stops.at(index + 1) ?? input,
      Home: stops.at(0),
      End: input,
    };
    const target = targets[event.key];
    if (target) {
      event.preventDefault();
      focusQuietly(target);
    } else if (typesCharacter(event) && event.key !== " ") {
      // Typed in the input: the key goes on to where focus is now.
      focusQuietly(input);
    }
  };
}
