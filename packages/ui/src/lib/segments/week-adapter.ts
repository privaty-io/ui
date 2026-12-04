import type { DateLabels } from "../config/date-labels.js";
import { formatIsoWeek, parseIsoWeek, weeksInYear } from "../dates/iso.js";
import { today, weekOf, weekRange } from "../dates/math.js";
import type { IsoDate, IsoWeek } from "../dates/types.js";
import { expandYear, parseWeekText } from "../formatting/paste.js";
import { kindsOf, segmentLimits, weekSegments } from "../formatting/segments.js";
import { years } from "./date-adapter.js";
import type { SegmentAdapter, SegmentParts } from "./types.js";

export interface WeekAdapterOptions {
  labels: () => DateLabels["weekPicker"];
  /** The year is a date's segment: its name and placeholder are too. */
  names: () => DateLabels["dateInput"];
  min?: () => IsoWeek | undefined;
  max?: () => IsoWeek | undefined;
  isDateDisabled?: () => ((date: IsoDate) => boolean) | undefined;
}

const now = () => parseIsoWeek(weekOf(today())) ?? { week: 1, weekYear: 2000 };

/** Whether a week is one its bounds rule out. A week is ruled out by its Monday. */
export function weekUnavailable(week: IsoWeek, options: WeekAdapterOptions): boolean {
  const min = options.min?.();
  const max = options.max?.();
  // An ISO week sorts as text.
  if (min !== undefined && parseIsoWeek(min) && week < min) return true;
  if (max !== undefined && parseIsoWeek(max) && week > max) return true;
  return options.isDateDisabled?.()?.(weekRange(week).start) === true;
}

// Week 53 of a year that has 52: the last week there is.
function lowered(parts: SegmentParts, options: WeekAdapterOptions) {
  const { week, year } = parts;
  if (typeof week !== "number" || typeof year !== "number") return null;
  const last = weeksInYear(year);
  if (week <= last) return null;
  return { parts: { ...parts, week: last }, said: options.labels().corrected(last, year) };
}

/**
 * An ISO week, typed as week and year in the order of a pattern from the labels. The year is
 * the week-numbering year, which is the calendar year of the week's Thursday.
 */
export function weekAdapter(options: WeekAdapterOptions): SegmentAdapter {
  const layout = () => weekSegments(options.labels().pattern);
  return {
    layout,
    read: (value) => {
      const week = value === null ? null : parseIsoWeek(value);
      return week ? { week: week.week, year: week.weekYear } : {};
    },
    write: ({ week, year }) =>
      typeof week === "number" && typeof year === "number" && year >= years.min
        ? formatIsoWeek(year, week)
        : null,
    fix: (parts) => lowered(parts, options),
    typed: (kind) => segmentLimits(kind),
    range: (kind, { year }) => {
      if (kind === "year") return years;
      return { min: 1, max: typeof year === "number" ? weeksInYear(year) : 53 };
    },
    start: (kind) => (kind === "year" ? now().weekYear : now().week),
    step: () => 1,
    page: (kind) => (kind === "year" ? 10 : 4),
    settle: (kind, value) => (kind === "year" ? expandYear(value) : value),
    label: (kind) => (kind === "year" ? options.names().yearLabel : options.labels().weekLabel),
    placeholder: (kind) => (kind === "year" ? options.names().year : options.labels().week),
    empty: () => options.names().empty,
    paste: (text) => parseWeekText(text, kindsOf(layout())),
    unavailable: (week) => weekUnavailable(week, options),
  };
}
