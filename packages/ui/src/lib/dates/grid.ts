import { dayNumber, fromDayNumber, isYear, monthLength, weekdayOf } from "./days.js";
import { formatIsoDate, formatIsoMonth, formatIsoWeek, isoWeek } from "./iso.js";
import type { CalendarDay, CalendarMonth, CalendarMonthOptions, CalendarWeek } from "./types.js";

// A month as rows of full weeks, for a grid to draw.

function dayOf(number: number, month: number, options: CalendarMonthOptions): CalendarDay {
  const parts = fromDayNumber(number);
  const iso = formatIsoDate(parts.year, parts.month, parts.day);
  const { min, max, isDateDisabled } = options;
  const out =
    !isYear(parts.year) || (min !== undefined && iso < min) || (max !== undefined && iso > max);
  return {
    iso,
    ...parts,
    weekday: weekdayOf(number),
    outside: parts.month !== month,
    today: iso === options.today,
    // The bounds are asked first: the function is only asked about a date inside them.
    disabled: out || (isDateDisabled?.(iso) ?? false),
  };
}

function weekOf(first: number, month: number, options: CalendarMonthOptions): CalendarWeek {
  const days = Array.from({ length: 7 }, (_, index) => dayOf(first + index, month, options));
  // A row's week is its Thursday's, whatever day the row starts on.
  const thursday = days.find((day) => day.weekday === 4);
  const { weekYear, week } = thursday
    ? isoWeek(thursday.year, thursday.month, thursday.day)
    : { weekYear: Number.NaN, week: Number.NaN };
  return { week, weekYear, iso: formatIsoWeek(weekYear, week), days };
}

/** Months are 1-based. */
export function calendarMonth(
  year: number,
  month: number,
  options: CalendarMonthOptions = {},
): CalendarMonth {
  const firstDayOfWeek = options.firstDayOfWeek ?? 1;
  const first = dayNumber(year, month, 1);
  const last = first + monthLength(year, month) - 1;
  // Back to the day the rows start on.
  const start = first - ((weekdayOf(first) - firstDayOfWeek + 7) % 7);
  const rows = options.fixedWeeks === true ? 6 : Math.floor((last - start) / 7) + 1;
  return {
    year,
    month,
    iso: formatIsoMonth(year, month),
    weeks: Array.from({ length: rows }, (_, row) => weekOf(start + row * 7, month, options)),
  };
}
