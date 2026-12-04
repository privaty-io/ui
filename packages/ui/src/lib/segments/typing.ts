import type { SegmentKind, SegmentLimits } from "../formatting/segments.js";

// The arithmetic of a segment that is typed into and stepped. No state, and no page.

export interface Typed {
  /** The digits typed in this visit to the segment. */
  digits: string;
  value: number;
  /** No further digit could belong to it. */
  done: boolean;
}

// Western, Arabic-Indic, Persian and full-width: the zero of each run of ten.
const zeros = [0x30, 0x660, 0x6f0, 0xff10];

/** The digit a character is, in the numerals a keyboard may write. */
export function digitOf(char: string): string | undefined {
  const code = char.codePointAt(0) ?? 0;
  const zero = zeros.find((base) => code >= base && code <= base + 9);
  return zero === undefined ? undefined : String(code - zero);
}

/**
 * A digit typed after `buffer`. It joins the digits before it, unless the number would then
 * be past what the segment holds: the segment starts over with it.
 */
export function typeDigit(limits: SegmentLimits, buffer: string, digit: string): Typed {
  let digits = buffer + digit;
  if (digits.length > limits.digits || Number(digits) > limits.max) digits = digit;
  const value = Number(digits);
  return { digits, value, done: digits.length >= limits.digits || value * 10 > limits.max };
}

/** `value` moved by `by`, round the range: past the end it comes in at the start. */
export function wrap(value: number, by: number, min: number, max: number): number {
  const span = max - min + 1;
  return ((((value - min + by) % span) + span) % span) + min;
}

/** To the next multiple of `step` in a direction, round the range. */
export function stepTo(
  value: number,
  direction: 1 | -1,
  step: number,
  min: number,
  max: number,
): number {
  if (step <= 1) return wrap(value, direction, min, max);
  const next =
    direction === 1
      ? Math.floor(value / step) * step + step
      : Math.ceil(value / step) * step - step;
  if (next > max) return min;
  return next < min ? Math.floor(max / step) * step : next;
}

/** A number written as a segment shows it. */
export function padded(value: number | string, digits: number): string {
  return String(value).padStart(digits, "0");
}

/** What a segment is called in `data-segment`. */
export function segmentName(kind: SegmentKind): string {
  return kind === "dayPeriod" ? "day-period" : kind;
}
