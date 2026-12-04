import type { DateLabels } from "../config/date-labels.js";
import { formatIsoMonth, parseIsoMonth } from "../dates/iso.js";
import { monthNames } from "../dates/locale.js";
import { monthRange, today } from "../dates/math.js";
import type { IsoDate, IsoMonth } from "../dates/types.js";
import { expandYear, parseMonthText } from "../formatting/paste.js";
import { monthSegments, segmentLimits, type SegmentKind } from "../formatting/segments.js";
import { years } from "./date-adapter.js";
import type { SegmentAdapter } from "./types.js";

export interface MonthAdapterOptions {
  locale: () => string | undefined;
  /** The segments are a date's: their names and placeholders are too. */
  labels: () => DateLabels["dateInput"];
  min?: () => IsoMonth | undefined;
  max?: () => IsoMonth | undefined;
  isDateDisabled?: () => ((date: IsoDate) => boolean) | undefined;
}

type MonthKind = "month" | "year";

function isMonthKind(kind: SegmentKind): kind is MonthKind {
  return kind === "month" || kind === "year";
}

const pages: Record<MonthKind, number> = { month: 3, year: 10 };
const now = () => parseIsoMonth(today().slice(0, 7)) ?? { month: 1, year: 2000 };

/** Whether a month is one its bounds rule out. A month is ruled out by its first day. */
export function monthUnavailable(month: IsoMonth, options: MonthAdapterOptions): boolean {
  const min = options.min?.();
  const max = options.max?.();
  // An ISO month sorts as text.
  if (min !== undefined && parseIsoMonth(min) && month < min) return true;
  if (max !== undefined && parseIsoMonth(max) && month > max) return true;
  return options.isDateDisabled?.()?.(monthRange(month).start) === true;
}

/** A month of a year, typed as month and year in the order of the locale. */
export function monthAdapter(options: MonthAdapterOptions): SegmentAdapter {
  return {
    layout: () => monthSegments(options.locale()),
    read: (value) => {
      const month = value === null ? null : parseIsoMonth(value);
      return month ? { month: month.month, year: month.year } : {};
    },
    write: ({ month, year }) =>
      typeof month === "number" && typeof year === "number" && year >= years.min
        ? formatIsoMonth(year, month)
        : null,
    typed: (kind) => segmentLimits(kind),
    range: (kind) => (kind === "year" ? years : segmentLimits(kind)),
    start: (kind) => (isMonthKind(kind) ? now()[kind] : 1),
    step: () => 1,
    page: (kind) => (isMonthKind(kind) ? pages[kind] : 1),
    settle: (kind, value) => (kind === "year" ? expandYear(value) : value),
    label: (kind) => (isMonthKind(kind) ? options.labels()[`${kind}Label`] : ""),
    placeholder: (kind) => (isMonthKind(kind) ? options.labels()[kind] : ""),
    empty: () => options.labels().empty,
    spoken: (kind, { month }) =>
      kind === "month" && typeof month === "number"
        ? monthNames(options.locale(), "long").at(month - 1)
        : undefined,
    paste: (text) => parseMonthText(text, { locale: options.locale() }),
    unavailable: (month) => monthUnavailable(month, options),
  };
}
