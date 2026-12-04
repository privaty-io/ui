import type { DateLabels } from "../config/date-labels.js";
import { parseIsoDate } from "../dates/iso.js";
import { weekOf, weekRange } from "../dates/math.js";
import { parseIsoWeek } from "../dates/iso.js";
import type { IsoDate, IsoMonth } from "../dates/types.js";
import { dateFormat, formatMonth, utc } from "../formatting/date.js";

// What the parts of a calendar are called, for a screen reader and for an announcement. Every
// function takes the locale: most are called from an event handler.

type Labels = DateLabels["calendar"];

/** "Saturday 7 March 2026". */
export function dayName(locale: string | undefined, date: IsoDate): string {
  return parseIsoDate(date) ? dateFormat({ locale, dateStyle: "full" }).format(utc(date)) : "";
}

/** "7 March 2026". */
export function longDate(locale: string | undefined, date: IsoDate): string {
  return parseIsoDate(date) ? dateFormat({ locale, dateStyle: "long" }).format(utc(date)) : "";
}

/** "March 2026", and in `month` mode the year alone. */
export function viewName(locale: string | undefined, month: IsoMonth, yearOnly = false): string {
  return yearOnly
    ? formatMonth(month, { locale, year: "numeric" })
    : formatMonth(month, { locale });
}

/** "Week 10, 2 \u2013 8 March 2026": the week by its label, and the days it runs over. */
export function weekName(locale: string | undefined, monday: IsoDate, labels: Labels): string {
  const week = parseIsoWeek(weekOf(monday));
  if (!week) return "";
  const { start, end } = weekRange(weekOf(monday));
  const days = dateFormat({ locale, dateStyle: "long" }).formatRange(utc(start), utc(end));
  return `${labels.weekOf(week.week, week.weekYear)}, ${days}`;
}

/** A day's name, and whether a range starts or ends on it. */
export function cellName(
  locale: string | undefined,
  date: IsoDate,
  labels: Labels,
  ends: { rangeStart: boolean; rangeEnd: boolean },
): string {
  const marks = [ends.rangeStart ? labels.rangeStart : "", ends.rangeEnd ? labels.rangeEnd : ""];
  return [dayName(locale, date), ...marks].filter(Boolean).join(", ");
}
