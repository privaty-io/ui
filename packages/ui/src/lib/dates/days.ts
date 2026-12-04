import type { DateParts } from "./types.js";

// Internal. Dates as a count of days, which is what the math is done on: no `Date`, and so no
// time zone. Day 0 is 1 January 1970, a Thursday.

export const minYear = 100;
export const maxYear = 9999;

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

const lengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** `NaN` for a month that is none. */
export function monthLength(year: number, month: number): number {
  if (month === 2 && isLeapYear(year)) return 29;
  return lengths.at(month - 1) ?? Number.NaN;
}

/** The day's number, for a date that exists. */
export function dayNumber(year: number, month: number, day: number): number {
  // The year starts in March here, so that the leap day is its last.
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yearOfEra = y - era * 400;
  const dayOfYear = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * 146_097 + dayOfEra - 719_468;
}

export function fromDayNumber(number: number): DateParts {
  const shifted = number + 719_468;
  const era = Math.floor(shifted / 146_097);
  const dayOfEra = shifted - era * 146_097;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1460) +
      Math.floor(dayOfEra / 36_524) -
      Math.floor(dayOfEra / 146_096)) /
      365,
  );
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const shiftedMonth = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * shiftedMonth + 2) / 5) + 1;
  const month = shiftedMonth < 10 ? shiftedMonth + 3 : shiftedMonth - 9;
  return { year: yearOfEra + era * 400 + (month <= 2 ? 1 : 0), month, day };
}

/** ISO weekday of a day's number: Monday is 1, Sunday is 7. */
export function weekdayOf(number: number): number {
  return ((((number + 3) % 7) + 7) % 7) + 1;
}

/** The number of the Monday that starts week 1 of a week-numbering year. */
export function firstMonday(weekYear: number): number {
  // Week 1 is the one with 4 January in it.
  const fourth = dayNumber(weekYear, 1, 4);
  return fourth - weekdayOf(fourth) + 1;
}

export function pad(value: number, length = 2): string {
  return String(value).padStart(length, "0");
}

/** Whether a year is one the library reads and writes. */
export function isYear(year: number): boolean {
  return Number.isInteger(year) && year >= minYear && year <= maxYear;
}
