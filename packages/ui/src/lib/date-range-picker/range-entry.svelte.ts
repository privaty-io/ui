import { on } from "svelte/events";
import { rangeOf } from "../calendar/selection.js";
import type { DateRange } from "../dates/types.js";
import { parseRangeText } from "../formatting/paste.js";
import { dateAdapter, type DateAdapterOptions } from "../segments/date-adapter.js";
import { SegmentedEntry } from "../segments/segmented-entry.svelte.js";
import type { SegmentedDetail } from "../segments/types.js";

// Two dates that are typed in one box, as one value. Each date is a `SegmentedEntry`; this
// makes the two of them one control: one tab stop, the arrows crossing from one to the other,
// one change and one commit for whatever is done to both.

type End = "start" | "end";

export interface RangeEntryOptions {
  dates: DateAdapterOptions;
  /** The `value` prop, and writing it: a new object every time. */
  value: () => DateRange | null | undefined;
  set: (next: DateRange) => void;
  defaultValue: () => DateRange | undefined;
  onchange: (value: DateRange, detail: SegmentedDetail) => void;
  oncommit: (value: DateRange, detail: SegmentedDetail) => void;
  disabled: () => boolean;
  readonly: () => boolean;
  /** The `form` prop of the control. */
  form: () => string | undefined;
  /** What stands between the two dates, for the clipboard. */
  separator: () => string;
}

/** A range with its earlier date first. One with an end missing is left as it is. */
export function inOrder(range: DateRange): DateRange {
  const { start, end } = range;
  return start !== null && end !== null && start > end ? { start: end, end: start } : range;
}

export class RangeEntry {
  readonly start: SegmentedEntry;
  readonly end: SegmentedEntry;
  readonly #options: RangeEntryOptions;
  // The date the keyboard was in last has the tab stop.
  #last = $state<End>("start");
  // While both dates are written, what each of them reports is held back and reported once.
  #together = false;
  #settled = false;

  readonly range = $derived.by(() => rangeOf(this.#options.value()));
  readonly complete = $derived.by(() => this.start.complete && this.end.complete);
  /** Whether anything is filled in. */
  readonly touched = $derived.by(() => this.start.touched || this.end.touched);
  readonly incomplete = $derived.by(() => this.touched && !this.complete);
  readonly unavailable = $derived.by(() => this.start.unavailable || this.end.unavailable);

  /** Create it while the component initializes. */
  constructor(options: RangeEntryOptions) {
    this.#options = options;
    this.start = this.#side("start");
    this.end = this.#side("end");
  }

  #side(which: End): SegmentedEntry {
    const options = this.#options;
    return new SegmentedEntry({
      adapter: dateAdapter(options.dates),
      value: () => this.range[which],
      set: (next) => {
        options.set({ ...this.range, [which]: next });
      },
      defaultValue: () => options.defaultValue()?.[which],
      onchange: () => {
        if (!this.#together) options.onchange(this.range, this.detail);
      },
      oncommit: () => {
        if (this.#together) this.#settled = true;
        else options.oncommit(this.range, this.detail);
      },
      onenter: () => {
        this.settle();
      },
      disabled: options.disabled,
      readonly: options.readonly,
      form: options.form,
      beyond: (direction) => {
        if (which === "start" && direction === 1) this.#first(this.end)?.focus();
        if (which === "end" && direction === -1) this.start.focus(true);
      },
      stop: () => this.#last === which,
    });
  }

  get detail(): SegmentedDetail {
    return { incomplete: this.incomplete, unavailable: this.unavailable };
  }

  get #key(): string {
    return `${this.range.start ?? ""}/${this.range.end ?? ""}`;
  }

  #first(entry: SegmentedEntry): HTMLElement | null {
    const kind = entry.kinds.at(0);
    return kind === undefined ? null : entry.segment(kind);
  }

  // Whatever is done to both dates is one change, and one commit.
  #both(act: () => void): void {
    const before = this.#key;
    this.#together = true;
    this.#settled = false;
    act();
    this.#together = false;
    if (this.#key !== before) this.#options.onchange(this.range, this.detail);
    if (this.#settled) this.#options.oncommit(this.range, this.detail);
  }

  #write(next: DateRange): void {
    this.start.pick(next.start, false);
    this.end.pick(next.end, false);
  }

  /** A range given as a whole: picked in the calendar, a preset, two dates that are pasted. */
  write(next: DateRange, commits = false): void {
    this.#both(() => {
      this.#write(commits ? inOrder(next) : next);
      if (!commits) return;
      this.start.commit(true);
      this.end.commit(true);
    });
  }

  /**
   * The value is settled: the control was left, or `Enter` was pressed. Two dates that were
   * typed the wrong way round are put in order. It is reported if something changed since the
   * last report.
   */
  settle(): void {
    this.#both(() => {
      this.#write(inOrder(this.range));
      this.start.commit();
      this.end.commit();
    });
  }

  /** Empties both dates, and says so. Focus goes to the first segment. */
  clear(): void {
    this.#both(() => {
      this.start.clear();
      this.end.clear();
    });
    this.focus();
  }

  /** Focus to the first empty segment, or to the first of the start. */
  focus(): void {
    if (this.start.complete && !this.end.complete) this.end.focus();
    else this.start.focus();
  }

  /** Listens on the group that holds both dates. Its element takes it with `{@attach}`. */
  readonly attach = (node: HTMLElement): (() => void) => {
    const capture = { capture: true };
    const stops = [
      on(node, "focusin", (event) => {
        // A press beside the dates, or on the label, lands on the group.
        if (event.target === node) this.focus();
        else if (event.target instanceof Node) {
          this.#last = this.end.group?.contains(event.target) === true ? "end" : "start";
        }
      }),
      // Two dates are pasted into both. One is left to the date the keyboard is in.
      on(
        node,
        "paste",
        (event) => {
          this.#paste(event);
        },
        capture,
      ),
      on(
        node,
        "copy",
        (event) => {
          this.#copy(event);
        },
        capture,
      ),
      on(
        node,
        "cut",
        (event) => {
          this.#copy(event);
        },
        capture,
      ),
    ];
    return () => {
      for (const stop of stops) stop();
    };
  };

  #paste(event: ClipboardEvent): void {
    const text = event.clipboardData?.getData("text/plain") ?? "";
    const pasted = parseRangeText(text, { locale: this.#options.dates.locale() });
    if (pasted?.end === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    this.write({ start: pasted.start, end: pasted.end });
  }

  #copy(event: ClipboardEvent): void {
    if (!this.complete) return;
    const text = `${this.start.text} ${this.#options.separator()} ${this.end.text}`;
    event.clipboardData?.setData("text/plain", text);
    event.preventDefault();
    event.stopPropagation();
  }
}
