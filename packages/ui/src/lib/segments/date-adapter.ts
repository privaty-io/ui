import { longDate } from "../calendar/names.js";
import type { DateLabels } from "../config/date-labels.js";
import { formatIsoDate, parseIsoDate } from "../dates/iso.js";
import { monthNames } from "../dates/locale.js";
import { compareDates, daysInMonth, today } from "../dates/math.js";
import type { IsoDate } from "../dates/types.js";
import { expandYear, parseDateText } from "../formatting/paste.js";
import { dateSegments, segmentLimits, type SegmentKind } from "../formatting/segments.js";
import type { SegmentAdapter, SegmentParts } from "./types.js";

export interface DateAdapterOptions {
  locale: () => string | undefined;
  labels: () => DateLabels["dateInput"];
  min?: () => IsoDate | undefined;
  max?: () => IsoDate | undefined;
  isDateDisabled?: () => ((date: IsoDate) => boolean) | undefined;
}

type DateKind = "day" | "month" | "year";

function isDateKind(kind: SegmentKind): kind is DateKind {
  return kind === "day" || kind === "month" || kind === "year";
}

// The year is unknown while February is typed: a leap year lets the 29th stand until it is.
const leap = 2024;
const pages: Record<DateKind, number> = { day: 7, month: 3, year: 10 };

/** The range a date's years are stepped in: the calendar engine reads no other. */
export const years = { min: 100, max: 9999 };

/** Whether a date is one its bounds rule out. */
export function dateUnavailable(date: IsoDate, options: DateAdapterOptions): boolean {
  const min = options.min?.();
  const max = options.max?.();
  if (min !== undefined && parseIsoDate(min) && compareDates(date, min) < 0) return true;
  if (max !== undefined && parseIsoDate(max) && compareDates(date, max) > 0) return true;
  return options.isDateDisabled?.()?.(date) === true;
}

function lowered(parts: SegmentParts, options: DateAdapterOptions) {
  const { day, month, year } = parts;
  if (typeof day !== "number" || typeof month !== "number" || typeof year !== "number") return null;
  const last = daysInMonth(year, month);
  if (day <= last) return null;
  const date = formatIsoDate(year, month, last);
  return {
    parts: { ...parts, day: last },
    said: options.labels().corrected(longDate(options.locale(), date)),
  };
}

const now = () => parseIsoDate(today()) ?? { day: 1, month: 1, year: 2000 };

/** A calendar date, typed as day, month and year in the order of the locale. */
export function dateAdapter(options: DateAdapterOptions): SegmentAdapter {
  return {
    layout: () => dateSegments(options.locale()),
    read: (value) => {
      const date = value === null ? null : parseIsoDate(value);
      return date ? { day: date.day, month: date.month, year: date.year } : {};
    },
    write: ({ day, month, year }) =>
      typeof day === "number" &&
      typeof month === "number" &&
      typeof year === "number" &&
      year >= 100
        ? formatIsoDate(year, month, day)
        : null,
    fix: (parts) => lowered(parts, options),
    typed: (kind) => segmentLimits(kind),
    range: (kind, { month, year }) => {
      if (kind === "year") return years;
      if (kind !== "day") return segmentLimits(kind);
      return { min: 1, max: typeof month === "number" ? daysInMonth(year ?? leap, month) : 31 };
    },
    start: (kind) => (isDateKind(kind) ? now()[kind] : 1),
    step: () => 1,
    page: (kind) => (isDateKind(kind) ? pages[kind] : 1),
    settle: (kind, value) => (kind === "year" ? expandYear(value) : value),
    label: (kind) => (isDateKind(kind) ? options.labels()[`${kind}Label`] : ""),
    placeholder: (kind) => (isDateKind(kind) ? options.labels()[kind] : ""),
    empty: () => options.labels().empty,
    spoken: (kind, { month }) =>
      kind === "month" && typeof month === "number"
        ? monthNames(options.locale(), "long").at(month - 1)
        : undefined,
    paste: (text) => parseDateText(text, { locale: options.locale() }),
    unavailable: (date) => dateUnavailable(date, options),
  };
}
