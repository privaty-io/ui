import { dayNumber, firstMonday, isYear, monthLength, pad, weekdayOf } from "./days.js";
import type {
  DateParts,
  IsoDate,
  IsoDateTime,
  IsoMonth,
  IsoTime,
  IsoWeek,
  MonthParts,
  TimeParts,
  WeekParts,
} from "./types.js";

// Reading and writing the ISO strings. The parsers are strict: a value that is malformed, or
// names something that does not exist (30 February, week 53 of a year with 52), is `null`.
// Nothing here throws.

const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/u;
const monthPattern = /^(\d{4})-(\d{2})$/u;
const weekPattern = /^(\d{4})-W(\d{2})$/u;
const timePattern = /^(\d{2}):(\d{2})(?::(\d{2}))?$/u;

type Text = string | null | undefined;

export function parseIsoDate(value: Text): DateParts | null {
  const match = datePattern.exec(value ?? "");
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (!isYear(year) || month < 1 || month > 12) return null;
  return day >= 1 && day <= monthLength(year, month) ? { year, month, day } : null;
}

export function formatIsoDate(year: number, month: number, day: number): IsoDate {
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

export function parseIsoMonth(value: Text): MonthParts | null {
  const match = monthPattern.exec(value ?? "");
  if (!match) return null;
  const [year, month] = [Number(match[1]), Number(match[2])];
  return isYear(year) && month >= 1 && month <= 12 ? { year, month } : null;
}

export function formatIsoMonth(year: number, month: number): IsoMonth {
  return `${pad(year, 4)}-${pad(month)}`;
}

/** How many ISO weeks a week-numbering year has. */
export function weeksInYear(weekYear: number): 52 | 53 {
  return firstMonday(weekYear + 1) - firstMonday(weekYear) === 371 ? 53 : 52;
}

export function parseIsoWeek(value: Text): WeekParts | null {
  const match = weekPattern.exec(value ?? "");
  if (!match) return null;
  const [weekYear, week] = [Number(match[1]), Number(match[2])];
  if (!isYear(weekYear)) return null;
  return week >= 1 && week <= weeksInYear(weekYear) ? { weekYear, week } : null;
}

export function formatIsoWeek(weekYear: number, week: number): IsoWeek {
  return `${pad(weekYear, 4)}-W${pad(week)}`;
}

/** `second` is 0 where the value names none. */
export function parseIsoTime(value: Text): TimeParts | null {
  const match = timePattern.exec(value ?? "");
  if (!match) return null;
  const [hour, minute, second] = [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)];
  return hour <= 23 && minute <= 59 && second <= 59 ? { hour, minute, second } : null;
}

/** `HH:mm`, or `HH:mm:ss` when a second is given. */
export function formatIsoTime(hour: number, minute: number, second?: number): IsoTime {
  const base = `${pad(hour)}:${pad(minute)}`;
  return second === undefined ? base : `${base}:${pad(second)}`;
}

export function parseIsoDateTime(value: Text): { date: IsoDate; time: IsoTime } | null {
  const [date, time, ...more] = (value ?? "").split("T");
  if (date === undefined || time === undefined || more.length > 0) return null;
  return parseIsoDate(date) && parseIsoTime(time) ? { date, time } : null;
}

export function formatIsoDateTime(date: IsoDate, time: IsoTime): IsoDateTime {
  return `${date}T${time}`;
}

/** The ISO week a day falls in. The year is the one its Thursday falls in. */
export function isoWeek(year: number, month: number, day: number): WeekParts {
  const number = dayNumber(year, month, day);
  const thursday = number - weekdayOf(number) + 4;
  // The week's year is the calendar year of its Thursday.
  let weekYear = year;
  if (thursday < firstMonday(weekYear)) weekYear -= 1;
  else if (thursday >= firstMonday(weekYear + 1)) weekYear += 1;
  return { weekYear, week: Math.floor((thursday - firstMonday(weekYear)) / 7) + 1 };
}
