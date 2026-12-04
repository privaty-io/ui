import { dayNumber, firstMonday, fromDayNumber, isYear, monthLength, weekdayOf } from "./days.js";
import {
  formatIsoDate,
  formatIsoMonth,
  formatIsoWeek,
  isoWeek,
  parseIsoDate,
  parseIsoMonth,
  parseIsoWeek,
} from "./iso.js";
import type { DateRange, IsoDate, IsoMonth, IsoWeek, MonthParts } from "./types.js";

// Date math on calendar fields. None of it depends on the machine's time zone, except
// `today()`. A function that is given a value it cannot read, or whose result would lie
// outside the years 0100 to 9999, returns an empty string, and `NaN` where it returns a number.

function fromNumber(number: number): IsoDate {
  const { year, month, day } = fromDayNumber(number);
  return isYear(year) ? formatIsoDate(year, month, day) : "";
}

function numberOf(date: IsoDate): number {
  const parts = parseIsoDate(date);
  return parts ? dayNumber(parts.year, parts.month, parts.day) : Number.NaN;
}

/**
 * The current date in the machine's time zone, or in the given one (an IANA name). The only
 * function here that reads the clock.
 */
export function today(timeZone?: string): IsoDate {
  const now = new Date();
  if (timeZone === undefined) {
    return formatIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }
  const parts = new Intl.DateTimeFormat("en-u-ca-gregory-nu-latn", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  const read = (type: string): number => Number(parts.find((part) => part.type === type)?.value);
  return formatIsoDate(read("year"), read("month"), read("day"));
}

export function addDays(date: IsoDate, count: number): IsoDate {
  const number = numberOf(date);
  return Number.isNaN(number) ? "" : fromNumber(number + Math.trunc(count));
}

/** Months are 1-based. */
export function addMonths(year: number, month: number, count: number): MonthParts {
  const index = year * 12 + (month - 1) + Math.trunc(count);
  return { year: Math.floor(index / 12), month: (((index % 12) + 12) % 12) + 1 };
}

export function daysInMonth(year: number, month: number): number {
  return monthLength(year, month);
}

/** The same day in another month, or that month's last day where it has no such day. */
export function addMonthsToDate(date: IsoDate, count: number): IsoDate {
  const parts = parseIsoDate(date);
  if (!parts) return "";
  const { year, month } = addMonths(parts.year, parts.month, count);
  if (!isYear(year)) return "";
  return formatIsoDate(year, month, Math.min(parts.day, monthLength(year, month)));
}

/** ISO weekday: Monday is 1, Sunday is 7. */
export function weekday(date: IsoDate): number {
  const number = numberOf(date);
  return Number.isNaN(number) ? Number.NaN : weekdayOf(number);
}

export function weekOf(date: IsoDate): IsoWeek {
  const parts = parseIsoDate(date);
  if (!parts) return "";
  const { weekYear, week } = isoWeek(parts.year, parts.month, parts.day);
  return isYear(weekYear) ? formatIsoWeek(weekYear, week) : "";
}

export function monthOf(date: IsoDate): IsoMonth {
  const parts = parseIsoDate(date);
  return parts ? formatIsoMonth(parts.year, parts.month) : "";
}

/** Monday to Sunday of an ISO week. */
export function weekRange(week: IsoWeek): { start: IsoDate; end: IsoDate } {
  const parts = parseIsoWeek(week);
  if (!parts) return { start: "", end: "" };
  const monday = firstMonday(parts.weekYear) + (parts.week - 1) * 7;
  return { start: fromNumber(monday), end: fromNumber(monday + 6) };
}

/** The first to the last day of a month. */
export function monthRange(month: IsoMonth): { start: IsoDate; end: IsoDate } {
  const parts = parseIsoMonth(month);
  if (!parts) return { start: "", end: "" };
  const last = monthLength(parts.year, parts.month);
  return {
    start: formatIsoDate(parts.year, parts.month, 1),
    end: formatIsoDate(parts.year, parts.month, last),
  };
}

/** The values compare as text. This says so where it is read. */
export function compareDates(a: string, b: string): -1 | 0 | 1 {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function clampDate(date: IsoDate, min?: IsoDate | null, max?: IsoDate | null): IsoDate {
  if (min !== undefined && min !== null && date < min) return min;
  if (max !== undefined && max !== null && date > max) return max;
  return date;
}

/** Inclusive. An end that is open is no limit. */
export function isDateInRange(date: IsoDate, range: DateRange): boolean {
  if (range.start !== null && date < range.start) return false;
  return range.end === null || date <= range.end;
}

/** The same range with its ends in order. */
export function normalizeRange(range: DateRange): DateRange {
  const { start, end } = range;
  if (start !== null && end !== null && start > end) return { start: end, end: start };
  return { start, end };
}
