import type { SegmentKind, SegmentLimits, SegmentPart } from "../formatting/segments.js";

/** What the segments hold: a number each, or nothing. The day period is 0 or 1. */
export type SegmentParts = Partial<Record<SegmentKind, number | null>>;

/** What a control of segments says with its value. */
export interface SegmentedDetail {
  /** Some segments are filled and some are not; the value is `null`. */
  incomplete: boolean;
  /** The value is one its bounds rule out. */
  unavailable: boolean;
}

/**
 * What a kind of value (a date, a time, a week) is to the segments it is typed in. Every
 * function is called late, from an event, so it reads its props and its locale as it runs.
 */
export interface SegmentAdapter {
  /** The segments and the text between them, in the order they are written. */
  layout: () => readonly SegmentPart[];
  /** The numbers of a value. A value that cannot be read gives none. */
  read: (value: string | null) => SegmentParts;
  /** The value the numbers make, when every segment has one. */
  write: (parts: SegmentParts) => string | null;
  /** Lowers what cannot be (31 April), and says what to announce. `null`: nothing to lower. */
  fix?: (parts: SegmentParts) => { parts: SegmentParts; said: string } | null;
  /** The widest range a segment is typed in. */
  typed: (kind: SegmentKind) => SegmentLimits;
  /** The range a segment is stepped in, by what the others hold. */
  range: (kind: SegmentKind, parts: SegmentParts) => { min: number; max: number };
  /** Where an empty segment starts when it is stepped. */
  start: (kind: SegmentKind) => number;
  /** How far an arrow moves a segment, and how far `PageUp` does. */
  step: (kind: SegmentKind) => number;
  page: (kind: SegmentKind) => number;
  /** What a typed number becomes as its segment is left: a year of two digits. */
  settle?: (kind: SegmentKind, value: number) => number;
  label: (kind: SegmentKind) => string;
  placeholder: (kind: SegmentKind) => string;
  /** What an empty segment says its value is. */
  empty: () => string;
  /** What a segment shows that is no number: the day period. */
  shown?: (kind: SegmentKind, value: number) => string | undefined;
  /** What a segment says in place of its number: the month's name. */
  spoken?: (kind: SegmentKind, parts: SegmentParts) => string | undefined;
  /** The number a typed letter means: the day period. */
  letter?: (kind: SegmentKind, char: string) => number | undefined;
  /** The value a pasted text names. */
  paste: (text: string) => string | null;
  unavailable: (value: string) => boolean;
}

/** One thing in the box, as it is drawn: a segment, or the text between two. */
export type SegmentItem =
  | { kind: "literal"; text: string }
  | {
      kind: SegmentKind;
      text: string;
      empty: boolean;
      label: string;
      min: number;
      max: number;
      now: number | undefined;
      spoken: string | undefined;
      tabindex: 0 | -1 | undefined;
      /** Whether it is typed with digits. */
      numeric: boolean;
    };

/** What a control hands the `SegmentedEntry` it creates. */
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
  /** The `form` prop: the id of the form the control belongs to when it stands outside it. */
  form?: () => string | undefined;
  /** For two groups in one box: an arrow or a finished segment at an end goes on from here. */
  beyond?: (direction: -1 | 1) => void;
  /** Whether this group has the control's tab stop. Default: it has. */
  stop?: () => boolean;
  /** `Enter`, for two groups in one box: the control settles both, in place of `commit`. */
  onenter?: () => void;
}
