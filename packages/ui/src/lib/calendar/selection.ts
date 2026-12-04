import { compareDates } from "../dates/math.js";
import type { DateRange, IsoDate } from "../dates/types.js";

// What a pick makes of a range, and what each day of a grid is to the range.

export const emptyRange: DateRange = { start: null, end: null };

/** A range as a value always has both keys. */
export function rangeOf(value: unknown): DateRange {
  if (typeof value !== "object" || value === null) return emptyRange;
  const { start = null, end = null } = value as Partial<DateRange>;
  return { start, end };
}

/** Whether exactly one end is set: the next pick completes it. */
export function isOpen(range: DateRange): boolean {
  return (range.start === null) !== (range.end === null);
}

/**
 * The range after a pick. With no range or a complete one the pick starts a new one; with one
 * end it completes it, the earlier date first.
 */
export function pickRange(range: DateRange, day: IsoDate): DateRange {
  const anchor = isOpen(range) ? (range.start ?? range.end) : null;
  if (anchor === null) return { start: day, end: null };
  return compareDates(day, anchor) < 0 ? { start: day, end: anchor } : { start: anchor, end: day };
}

export interface DayFlags {
  selected: boolean;
  inRange: boolean;
  rangeStart: boolean;
  rangeEnd: boolean;
  /** Between the one end that is set and the day the pointer or the keyboard is on. */
  preview: boolean;
}

const between = (day: IsoDate, a: IsoDate, b: IsoDate): boolean =>
  a <= b ? day >= a && day <= b : day >= b && day <= a;

/** What a day is to a range, and to the range that the next pick on `target` would make. */
export function rangeFlags(day: IsoDate, range: DateRange, target: IsoDate | null): DayFlags {
  const { start, end } = range;
  const complete = start !== null && end !== null;
  const anchor = complete ? null : (start ?? end);
  const inRange = complete && day >= start && day <= end;
  return {
    selected: inRange || day === anchor,
    inRange,
    rangeStart: day === start,
    rangeEnd: day === end,
    preview: anchor !== null && target !== null && between(day, anchor, target),
  };
}
