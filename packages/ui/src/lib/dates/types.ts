// The only date and time values the library reads or writes. They are the strings native
// inputs submit, they sort as text, and they carry no time zone. The aliases are `string`:
// they say what a value is meant to be, and are no branded types.

/** `YYYY-MM-DD` */
export type IsoDate = string;
/** `YYYY-MM` */
export type IsoMonth = string;
/** `YYYY-Www`, an ISO 8601 week */
export type IsoWeek = string;
/** `HH:mm` or `HH:mm:ss` */
export type IsoTime = string;
/** `YYYY-MM-DDTHH:mm`, or with `:ss` */
export type IsoDateTime = string;

export interface DateRange {
  start: IsoDate | null;
  end: IsoDate | null;
}

/** Months are 1-based: January is 1. */
export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export interface MonthParts {
  year: number;
  month: number;
}

/** The year is the one the week's Thursday falls in. */
export interface WeekParts {
  weekYear: number;
  week: number;
}

export interface TimeParts {
  hour: number;
  minute: number;
  /** 0 where the value names none. */
  second: number;
}

export interface CalendarMonthOptions {
  /** ISO weekday the rows start on: Monday is 1, Sunday is 7. Default 1. */
  firstDayOfWeek?: number;
  /** Always six rows. Default `false`. */
  fixedWeeks?: boolean;
  /** Passed in, never read from the clock. */
  today?: IsoDate;
  min?: IsoDate;
  max?: IsoDate;
  isDateDisabled?: (date: IsoDate) => boolean;
}

export interface CalendarDay {
  iso: IsoDate;
  year: number;
  month: number;
  day: number;
  /** ISO weekday: Monday is 1, Sunday is 7. */
  weekday: number;
  /** Belongs to a neighbouring month. */
  outside: boolean;
  today: boolean;
  /** Outside `min` and `max`, or `isDateDisabled` said so. */
  disabled: boolean;
}

export interface CalendarWeek {
  week: number;
  weekYear: number;
  iso: IsoWeek;
  /** Exactly seven. */
  days: CalendarDay[];
}

export interface CalendarMonth {
  year: number;
  month: number;
  iso: IsoMonth;
  weeks: CalendarWeek[];
}
