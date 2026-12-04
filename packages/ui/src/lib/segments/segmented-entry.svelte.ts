import { flushSync, untrack } from "svelte";
import type { Attachment } from "svelte/attachments";
import { announce } from "../announcer/announcer.js";
import { handleChoiceReset } from "../field/form-reset.svelte.js";
import { kindsOf, type SegmentKind } from "../formatting/segments.js";
import { listen } from "./segment-events.js";
import type { SegmentAdapter, SegmentedDetail, SegmentItem, SegmentParts } from "./types.js";
import { described, erased, settled, stepped, typedInto, type Typing } from "./segment-edits.js";
import { digitOf, segmentName } from "./typing.js";

// What a control that is typed in segments does with what is typed: the numbers of the
// segments, the value they make, change and commit, and form reset. A control creates one
// for each value it holds (a range has two) and draws it with `SegmentGroup`.

export interface SegmentedEntryOptions {
  adapter: SegmentAdapter;
  /** The `value` prop, and writing it. */
  value: () => string | null | undefined;
  set: (next: string | null) => void;
  defaultValue: () => string | null | undefined;
  onchange: (value: string | null, detail: SegmentedDetail) => void;
  oncommit: (value: string | null, detail: SegmentedDetail) => void;
  disabled: () => boolean;
  readonly: () => boolean;
  /** For two groups in one box: an arrow or a finished segment at an end goes on from here. */
  beyond?: (direction: -1 | 1) => void;
  /** Whether this group has the control's tab stop. Default: it has. */
  stop?: () => boolean;
  /** `Enter`, for two groups in one box: the control settles both, in place of `commit`. */
  onenter?: () => void;
}

export class SegmentedEntry {
  readonly #options: SegmentedEntryOptions;
  readonly #mounted: string | null;
  #committed: string;
  /** The element that holds the segments. Written by `attach`. */
  group = $state.raw<HTMLElement | null>(null);
  // What was typed counts while the value is the one it was typed on.
  #typed = $state.raw<{ base: string | null; parts: SegmentParts }>({ base: null, parts: {} });
  // The segment that is being typed into, and its digits so far.
  #typing = $state.raw<Typing | null>(null);
  #last = $state<SegmentKind>();

  readonly value = $derived.by(() => this.#options.value() ?? null);
  readonly kinds = $derived.by(() => kindsOf(this.#adapter.layout()));
  readonly parts = $derived.by(() =>
    this.#typed.base === this.value ? this.#typed.parts : this.#adapter.read(this.value),
  );
  readonly complete = $derived.by(() => this.#whole(this.parts, this.#typing));
  /** Whether anything is filled in. */
  readonly touched = $derived.by(() => this.kinds.some((kind) => this.#has(kind)));
  readonly incomplete = $derived.by(() => this.touched && !this.complete);
  readonly unavailable = $derived.by(
    () => this.complete && this.value !== null && this.#adapter.unavailable(this.value),
  );
  readonly items = $derived.by((): SegmentItem[] =>
    this.#adapter
      .layout()
      .map((part) => (part.kind === "literal" ? part : this.#describe(part.kind))),
  );

  /** Create it while the component initializes. */
  constructor(options: SegmentedEntryOptions) {
    this.#options = options;
    this.#mounted = untrack(() => this.value);
    this.#typed = { base: this.#mounted, parts: untrack(() => this.#adapter.read(this.#mounted)) };
    this.#committed = untrack(() => this.#key);
    // A value from outside takes the place of what was typed, leftovers included.
    $effect.pre(() => {
      const value = this.value;
      if (untrack(() => this.#typed.base) === value) return;
      this.#typed = { base: value, parts: untrack(() => this.#adapter.read(value)) };
      this.#typing = null;
    });
    handleChoiceReset({
      owner: () => this.group?.closest("form"),
      apply: () => {
        const target = options.defaultValue();
        this.#take(target === undefined ? this.#mounted : target);
      },
    });
  }

  get #adapter(): SegmentAdapter {
    return this.#options.adapter;
  }

  get #key(): string {
    return `${this.value ?? ""}|${String(this.incomplete)}`;
  }

  get disabled(): boolean {
    return this.#options.disabled();
  }

  get readonly(): boolean {
    return this.#options.readonly();
  }

  get #locked(): boolean {
    return this.disabled || this.readonly;
  }

  get detail(): SegmentedDetail {
    return { incomplete: this.incomplete, unavailable: this.unavailable };
  }

  /** The whole of it as it is shown, for the clipboard. */
  get text(): string {
    return this.items.map((item) => item.text).join("");
  }

  /** Listens on the group. Its element takes it with `{@attach}`. */
  readonly attach: Attachment<HTMLElement> = (node) => {
    this.group = node;
    const stop = listen(node, this);
    return () => {
      stop();
      this.group = null;
    };
  };

  #has(kind: SegmentKind): boolean {
    return typeof this.parts[kind] === "number" || this.#typing?.kind === kind;
  }

  // A year that is being typed is no year yet: 29 February would be lowered at its first digit.
  #whole(parts: SegmentParts, typing: Typing | null): boolean {
    const pending = typing !== null && this.#adapter.typed(typing.kind).digits > 2;
    return !pending && this.kinds.every((kind) => typeof parts[kind] === "number");
  }

  #describe(kind: SegmentKind): SegmentItem {
    const known = this.#last !== undefined && this.kinds.includes(this.#last);
    const stop = known ? this.#last : this.kinds.at(0);
    const held = kind === stop && this.#options.stop?.() !== false;
    return {
      ...described(this.#adapter, kind, this.parts, this.#typing),
      tabindex: this.disabled ? undefined : held ? 0 : -1,
    };
  }

  // Every change the user makes ends here: the numbers, and the value they make.
  #apply(next: SegmentParts, typing: Typing | null = null): void {
    let parts = next;
    let value: string | null = null;
    if (this.#whole(parts, typing)) {
      const fixed = this.#adapter.fix?.(parts);
      if (fixed) {
        parts = fixed.parts;
        announce(fixed.said);
      }
      value = this.#adapter.write(parts);
    }
    const before = this.value;
    this.#typing = typing;
    this.#typed = { base: value, parts };
    if (value === before) return;
    this.#options.set(value);
    this.#options.onchange(value, this.detail);
  }

  // A value that is given, not typed: by a reset. It fires nothing.
  #take(value: string | null): void {
    this.#typing = null;
    this.#typed = { base: value, parts: this.#adapter.read(value) };
    this.#options.set(value);
    this.#committed = this.#key;
  }

  #digit(kind: SegmentKind, digit: string): SegmentKind {
    const next = typedInto(this.#adapter, kind, this.#typing, digit);
    if (next === undefined) return kind;
    this.#apply({ ...this.parts, [kind]: next.value }, next.typing);
    // A segment that is full hands on to the next.
    const full = next.typing === null && next.value !== null;
    return full ? (this.move(kind, 1) ?? kind) : kind;
  }

  #char(kind: SegmentKind, char: string): SegmentKind {
    const digit = digitOf(char);
    if (digit !== undefined) return this.#digit(kind, digit);
    if (/\p{L}/u.test(char)) {
      const meant = this.#adapter.letter?.(kind, char);
      if (meant !== undefined) this.#apply({ ...this.parts, [kind]: meant });
      return kind;
    }
    // Anything else is a separator: on to the next segment, from one that has content.
    return this.#has(kind) ? (this.move(kind, 1) ?? kind) : kind;
  }

  /** The element of a segment. */
  segment(kind: SegmentKind): HTMLElement | null {
    const name = segmentName(kind);
    return this.group?.querySelector<HTMLElement>(`[data-segment="${name}"]`) ?? null;
  }

  /** Text that was typed into a segment: digits, a separator, the letter of a day period. */
  type(kind: SegmentKind, text: string): void {
    if (this.#locked) return;
    let at = kind;
    for (const char of text) at = this.#char(at, char);
  }

  /** Takes the last digit off, and from an empty segment goes to the one before. */
  erase(kind: SegmentKind): void {
    if (this.#locked) return;
    const left = erased(this.#adapter, kind, this.parts[kind], this.#typing);
    if (left === undefined) this.move(kind, -1);
    else this.#apply({ ...this.parts, [kind]: left.value }, left.typing);
  }

  empty(kind: SegmentKind): void {
    if (!this.#locked) this.#apply({ ...this.parts, [kind]: null });
  }

  /** One step, or a page of them, round the segment's range. An empty segment starts. */
  step(kind: SegmentKind, direction: 1 | -1, page = false): void {
    if (this.#locked) return;
    const next = stepped(this.#adapter, kind, this.parts, page ? "page" : "step", direction);
    this.#apply({ ...this.parts, [kind]: next });
  }

  /** To the lowest or the highest the segment can be. */
  edge(kind: SegmentKind, end: "min" | "max"): void {
    if (this.#locked) return;
    this.#apply({ ...this.parts, [kind]: this.#adapter.range(kind, this.parts)[end] });
  }

  /** Focus to the segment before or after. It says which that is, when there is one. */
  move(kind: SegmentKind, by: -1 | 1): SegmentKind | undefined {
    const index = this.kinds.indexOf(kind) + by;
    const next = index < 0 ? undefined : this.kinds.at(index);
    if (next === undefined) this.#options.beyond?.(by);
    else this.segment(next)?.focus();
    return next;
  }

  /** A segment took focus: it is where `Tab` comes back to. */
  seen(kind: SegmentKind): void {
    this.#last = kind;
  }

  /** A segment lost focus: what was being typed into it is a number now. */
  leave(kind: SegmentKind): void {
    const typing = this.#typing;
    if (typing?.kind !== kind) return;
    const value = settled(this.#adapter, kind, Number(typing.digits));
    this.#apply({ ...this.parts, [kind]: value });
  }

  /** `Enter`: the value is settled, and the form it is in is submitted. */
  enter(kind: SegmentKind): void {
    this.leave(kind);
    (this.#options.onenter ?? this.commit.bind(this, false))();
    // Firefox submits before the page has caught up with what was just written.
    flushSync();
    this.group?.closest("form")?.requestSubmit();
  }

  paste(text: string): void {
    const value = this.#adapter.paste(text.trim());
    if (value !== null) this.pick(value, false);
  }

  /** A value given as a whole: pasted, or picked in the popup, which settles it at once. */
  pick(value: string | null, commits = true): void {
    if (this.#locked) return;
    this.#apply(this.#adapter.read(value));
    if (commits) this.commit(true);
  }

  /** Whether a press is all it takes to change the segment: it has two values. */
  toggles(kind: SegmentKind): boolean {
    return this.#adapter.typed(kind).digits === 0;
  }

  /** Focus to the first empty segment, or to the first. `end`: to the last, coming from after. */
  focus(end = false): void {
    const empty = this.kinds.find((kind) => !this.#has(kind));
    const kind = end ? this.kinds.at(-1) : (empty ?? this.kinds.at(0));
    if (kind !== undefined) this.segment(kind)?.focus();
  }

  /** Empties every segment, and says so. Focus stays in the control. */
  clear(): void {
    if (this.#locked) return;
    this.#apply({});
    this.commit(true);
    this.focus();
  }

  /** Reports the value as settled. Unless `always`, only when it differs from the last report. */
  commit(always = false): void {
    if (!always && this.#key === this.#committed) return;
    this.#committed = this.#key;
    this.#options.oncommit(this.value, this.detail);
  }
}
