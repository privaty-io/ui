import { getUiConfig } from "../config/context.svelte.js";
import {
  parseIsoDate,
  parseIsoDateTime,
  parseIsoMonth,
  parseIsoTime,
  parseIsoWeek,
} from "../dates/iso.js";
import type { IsoDate, IsoDateTime, IsoMonth, IsoTime, IsoWeek } from "../dates/types.js";
import type { HourCycle } from "../types.js";
import { contextLocale } from "./locale.js";

// Dates and times as the user's locale writes them. The values are the ISO strings of the
// calendar engine: plain calendar dates and wall-clock times, with no time zone. An empty or
// malformed value is written as an empty string; nothing here throws.

/** `Intl.DateTimeFormatOptions`, and the locale to format in. */
export interface FormatDateOptions extends Omit<Intl.DateTimeFormatOptions, "hourCycle"> {
  /**
   * A BCP 47 tag. Default: `locale` from config where a component is initializing or rendering,
   * and the runtime's own locale anywhere else.
   */
  locale?: string;
  /** 12 or 24, or one of `Intl`'s own names. Default: the locale's. */
  hourCycle?: HourCycle | Intl.DateTimeFormatOptions["hourCycle"];
}

export interface FormatWeekOptions {
  /** How a week is written. Default: `labels.calendar.weekOf` from config. */
  label?: (week: number, year: number) => string;
}

type Text = string | null | undefined;

const cache = new Map<string, Intl.DateTimeFormat>();

/** A formatter for these options, in UTC and the Gregorian calendar. */
export function dateFormat(options: FormatDateOptions): Intl.DateTimeFormat {
  const { locale = contextLocale(), hourCycle, ...rest } = options;
  const cycle = typeof hourCycle === "number" ? (hourCycle === 12 ? "h12" : "h23") : hourCycle;
  const sorted = Object.entries({ ...rest, hourCycle: cycle }).toSorted(([a], [b]) =>
    a < b ? -1 : 1,
  );
  const key = `${locale ?? ""}|${JSON.stringify(sorted)}`;
  let format = cache.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, {
      ...rest,
      hourCycle: cycle,
      calendar: "gregory",
      timeZone: "UTC",
    });
    if (cache.size < 200) cache.set(key, format);
  }
  return format;
}

/** The instant in UTC that carries these calendar fields. */
export function utc(date: Text, time?: Text): number {
  const day = parseIsoDate(date) ?? { year: 2000, month: 1, day: 1 };
  const clock = parseIsoTime(time) ?? { hour: 0, minute: 0, second: 0 };
  return Date.UTC(day.year, day.month - 1, day.day, clock.hour, clock.minute, clock.second);
}

function styled(options: FormatDateOptions, fields: Intl.DateTimeFormatOptions) {
  const { locale: _locale, hourCycle: _cycle, ...rest } = options;
  // Options of the caller's own replace the default fields as a whole.
  return Object.keys(rest).length > 0 ? options : { ...options, ...fields };
}

/** Default: the locale's numeric date, with a full year. */
export function formatDate(date: IsoDate | null | undefined, options: FormatDateOptions = {}) {
  if (!parseIsoDate(date)) return "";
  const fields = { year: "numeric", month: "numeric", day: "numeric" } as const;
  return dateFormat(styled(options, fields)).format(utc(date));
}

/** Default: hours and minutes, and seconds where the value has them. */
export function formatTime(time: IsoTime | null | undefined, options: FormatDateOptions = {}) {
  if (!parseIsoTime(time)) return "";
  const seconds = (time ?? "").length > 5 ? ({ second: "2-digit" } as const) : {};
  const fields = { hour: "numeric", minute: "2-digit", ...seconds } as const;
  return dateFormat(styled(options, fields)).format(utc(null, time));
}

export function formatDateTime(
  value: IsoDateTime | null | undefined,
  options: FormatDateOptions = {},
): string {
  const parts = parseIsoDateTime(value);
  if (!parts) return "";
  const seconds = parts.time.length > 5 ? ({ second: "2-digit" } as const) : {};
  const fields = {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    ...seconds,
  } as const;
  return dateFormat(styled(options, fields)).format(utc(parts.date, parts.time));
}

/** Default: the month's name and the year, "March 2026". */
export function formatMonth(month: IsoMonth | null | undefined, options: FormatDateOptions = {}) {
  const parts = parseIsoMonth(month);
  if (!parts) return "";
  const fields = { year: "numeric", month: "long" } as const;
  return dateFormat(styled(options, fields)).format(Date.UTC(parts.year, parts.month - 1, 1));
}

function weekLabel(): FormatWeekOptions["label"] {
  try {
    return getUiConfig().labels.calendar.weekOf;
  } catch {
    return undefined;
  }
}

/** "Week 12, 2026", by `labels.calendar.weekOf` where a component is, or by `label`. */
export function formatWeek(week: IsoWeek | null | undefined, options: FormatWeekOptions = {}) {
  const parts = parseIsoWeek(week);
  if (!parts) return "";
  const label = options.label ?? weekLabel();
  if (label) return label(parts.week, parts.weekYear);
  return `Week ${String(parts.week)}, ${String(parts.weekYear)}`;
}

/** The two dates as one text, with what they share written once: "Mar 3 \u2013 7, 2026". */
export function formatDateRange(
  start: IsoDate | null | undefined,
  end: IsoDate | null | undefined,
  options: FormatDateOptions = {},
): string {
  if (!parseIsoDate(start) || !parseIsoDate(end)) return "";
  const format = dateFormat(styled(options, { dateStyle: "medium" }));
  return format.formatRange(utc(start), utc(end));
}
