import {
  formatIsoDate,
  formatIsoMonth,
  formatIsoTime,
  formatIsoWeek,
  parseIsoDate,
  parseIsoDateTime,
  parseIsoMonth,
  parseIsoTime,
  parseIsoWeek,
} from "../dates/iso.js";
import { monthOf, today as currentDate, weekOf } from "../dates/math.js";
import type { DateRange, IsoDate, IsoMonth, IsoTime, IsoWeek } from "../dates/types.js";
import type { TimeGranularity } from "../types.js";
import { contextLocale } from "./locale.js";
import { dateSegments, dayPeriods, kindsOf, monthSegments, type SegmentKind } from "./segments.js";

// Text that is pasted into a segmented control, read as a whole: an ISO string of the control's
// kind as it is, an ISO string of a neighbouring kind converted, and otherwise the numbers in
// the order the locale writes them, with whatever stands between them. Anything else is `null`,
// and the control keeps what it has.

export interface PasteOptions {
  locale?: string;
  /** For a year of two digits. Default: the current date. */
  today?: IsoDate;
}

/**
 * A year of one or two digits, read into the hundred years that end twenty years after
 * `today`.
 */
export function expandYear(year: number, today: IsoDate = currentDate()): number {
  if (year >= 100) return year;
  const last = (parseIsoDate(today)?.year ?? 2000) + 20;
  const candidate = last - (last % 100) + year;
  return candidate > last ? candidate - 100 : candidate;
}

/** The runs of digits in a text, as they are written. */
function digitRuns(text: string): string[] {
  return text.match(/\d+/gu) ?? [];
}

/** The date of an ISO date or date-time. */
function isoDateOf(text: string): IsoDate | null {
  if (parseIsoDate(text)) return text;
  return parseIsoDateTime(text)?.date ?? null;
}

// Numbers in the order of `kinds`: one run for each, or one run that holds them all.
function fields(text: string, kinds: readonly SegmentKind[]): Map<SegmentKind, string> | null {
  let runs = digitRuns(text);
  const widths = kinds.map((kind) => (kind === "year" ? 4 : 2));
  const all = widths.reduce((sum, width) => sum + width, 0);
  if (runs.length === 1 && runs[0]?.length === all) {
    const [whole] = runs;
    let from = 0;
    runs = widths.map((width) => whole.slice(from, (from += width)));
  }
  if (runs.length !== kinds.length) return null;
  return new Map(kinds.map((kind, index) => [kind, runs[index] ?? ""]));
}

function yearOf(text: string | undefined, today: IsoDate | undefined): number {
  if (text === undefined || text.length > 4) return Number.NaN;
  return text.length <= 2 ? expandYear(Number(text), today) : Number(text);
}

/** An ISO date, an ISO date-time, or a date in the locale's order. */
export function parseDateText(text: string, options: PasteOptions = {}): IsoDate | null {
  const trimmed = text.trim();
  const iso = isoDateOf(trimmed);
  if (iso !== null) return iso;
  const read = fields(trimmed, kindsOf(dateSegments(options.locale ?? contextLocale())));
  if (!read) return null;
  const year = yearOf(read.get("year"), options.today);
  const date = formatIsoDate(year, Number(read.get("month")), Number(read.get("day")));
  return parseIsoDate(date) ? date : null;
}

/** An ISO month, the month of an ISO date or date-time, or month and year in the locale's order. */
export function parseMonthText(text: string, options: PasteOptions = {}): IsoMonth | null {
  const trimmed = text.trim();
  if (parseIsoMonth(trimmed)) return trimmed;
  const iso = isoDateOf(trimmed);
  if (iso !== null) return monthOf(iso);
  const read = fields(trimmed, kindsOf(monthSegments(options.locale ?? contextLocale())));
  if (!read) return null;
  const month = formatIsoMonth(yearOf(read.get("year"), options.today), Number(read.get("month")));
  return parseIsoMonth(month) ? month : null;
}

/**
 * An ISO week, the week of an ISO date or date-time, or week and year in the order of
 * `kinds`, which is the order of the field's pattern.
 */
export function parseWeekText(
  text: string,
  kinds: readonly SegmentKind[],
  options: PasteOptions = {},
): IsoWeek | null {
  const trimmed = text.trim();
  if (parseIsoWeek(trimmed)) return trimmed;
  const iso = isoDateOf(trimmed);
  if (iso !== null) return weekOf(iso);
  const read = fields(trimmed, kinds);
  if (!read) return null;
  const week = formatIsoWeek(yearOf(read.get("year"), options.today), Number(read.get("week")));
  return parseIsoWeek(week) ? week : null;
}

export interface PasteTimeOptions {
  locale?: string;
  granularity?: TimeGranularity;
}

function fold(text: string): string {
  return text.toLocaleLowerCase().replaceAll(/[\s.\u200E\u200F]/gu, "");
}

// Which half of the day a text names: by the locale's own words, or by the letters every
// keyboard has.
function periodIn(text: string, locale: string | undefined): 0 | 1 | null {
  const folded = fold(text);
  const [before, after] = dayPeriods(locale).map((period) => fold(period));
  if (after !== undefined && after !== "" && folded.includes(after)) return 1;
  if (before !== undefined && before !== "" && folded.includes(before)) return 0;
  if (/p\.?m?\.?$/u.test(folded)) return 1;
  return /a\.?m?\.?$/u.test(folded) ? 0 : null;
}

/** An ISO time, the time of an ISO date-time, or a time as the locale writes one. */
export function parseTimeText(text: string, options: PasteTimeOptions = {}): IsoTime | null {
  const trimmed = text.trim();
  const iso = parseIsoTime(trimmed) ?? parseIsoTime(parseIsoDateTime(trimmed)?.time);
  const withSeconds = options.granularity === "second";
  if (iso) return formatIsoTime(iso.hour, iso.minute, withSeconds ? iso.second : undefined);
  const runs = digitRuns(trimmed);
  if (runs.length < 2 || runs.length > 3 || runs.some((run) => run.length > 2)) return null;
  let hour = Number(runs[0]);
  const period = periodIn(trimmed, options.locale ?? contextLocale());
  if (period !== null) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + period * 12;
  }
  const time = formatIsoTime(hour, Number(runs[1]), withSeconds ? Number(runs[2] ?? 0) : undefined);
  return parseIsoTime(time) && Number(runs[2] ?? 0) <= 59 ? time : null;
}

function halves(text: string): [string, string] | null {
  // An ISO interval first: its slash would otherwise be read as a separator inside a date.
  for (const separator of [/\//u, /\s*[\u2013\u2014]\s*/u, /\s+-\s+/u, /\s+to\s+/iu]) {
    const parts = text.split(separator);
    const [first, second] = parts;
    if (parts.length === 2 && first !== undefined && second !== undefined) return [first, second];
  }
  return null;
}

/**
 * Two dates, as an ISO interval or with a dash between them, or one date. With one date
 * `end` is `undefined`: the control puts it where the focus is.
 */
export function parseRangeText(
  text: string,
  options: PasteOptions = {},
): { start: IsoDate; end: IsoDate | undefined } | null {
  const trimmed = text.trim();
  const single = parseDateText(trimmed, options);
  if (single !== null) return { start: single, end: undefined };
  const pair = halves(trimmed);
  if (pair) {
    const [start, end] = pair.map((half) => parseDateText(half, options));
    if (typeof start === "string" && typeof end === "string") return { start, end };
  }
  // Six numbers with anything between them: two dates in the locale's order.
  const runs = digitRuns(trimmed);
  if (runs.length !== 6) return null;
  const start = parseDateText(runs.slice(0, 3).join(" "), options);
  const end = parseDateText(runs.slice(3).join(" "), options);
  return start !== null && end !== null ? { start, end } : null;
}

/** The range a pasted text gives, for a caller that wants both ends or nothing. */
export function isCompleteRange(range: DateRange): range is { start: IsoDate; end: IsoDate } {
  return range.start !== null && range.end !== null;
}
