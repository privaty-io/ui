# Calendar engine

Status: Built (2026-12-04) · Tier 1.0 · Phase 5 · v0: exists; extended

Public. Pure date math and ISO string handling: no DOM, no state, no clock
unless asked. [`Calendar`](../components/calendar.md) and every date and
time control are built on it, and it is exported for projects that need the
same math.

## Value formats

These are the only date and time values the library reads or writes. They
are the strings native inputs submit, they sort lexicographically, and they
carry no time zone.

| Kind      | Type alias    | Format                           | Example            |
| --------- | ------------- | -------------------------------- | ------------------ |
| Date      | `IsoDate`     | `YYYY-MM-DD`                     | `2026-03-07`       |
| Month     | `IsoMonth`    | `YYYY-MM`                        | `2026-03`          |
| Week      | `IsoWeek`     | `YYYY-Www`                       | `2026-W10`         |
| Time      | `IsoTime`     | `HH:mm` or `HH:mm:ss`            | `14:30`            |
| Date-time | `IsoDateTime` | `YYYY-MM-DDTHH:mm` or with `:ss` | `2026-03-07T14:30` |

```ts
interface DateRange {
  start: IsoDate | null;
  end: IsoDate | null;
}
```

The aliases are `string`; they document intent and are not branded types.

## Conventions

- Months are 1-based everywhere (January is 1), matching the strings.
- Weekdays are ISO-numbered: Monday is 1, Sunday is 7.
- Weeks are ISO 8601 weeks: week 1 contains the year's first Thursday; a
  week belongs to the year its Thursday falls in.
- Supported years: 0100 to 9999. Parsers reject anything outside.
- All math is done on calendar fields. No function depends on the
  machine's time zone, except `today()`.
- Parsers are strict and return `null` for malformed or non-existent
  values (`2026-02-30`). Nothing throws.

## Functions

### Parsing and formatting

| Function                               | Returns                                    |
| -------------------------------------- | ------------------------------------------ |
| `parseIsoDate(value)`                  | `{ year, month, day } \| null`             |
| `formatIsoDate(year, month, day)`      | `IsoDate`                                  |
| `parseIsoMonth(value)`                 | `{ year, month } \| null`                  |
| `formatIsoMonth(year, month)`          | `IsoMonth`                                 |
| `parseIsoWeek(value)`                  | `{ weekYear, week } \| null`               |
| `formatIsoWeek(weekYear, week)`        | `IsoWeek`                                  |
| `parseIsoTime(value)`                  | `{ hour, minute, second } \| null`         |
| `formatIsoTime(hour, minute, second?)` | `IsoTime`                                  |
| `parseIsoDateTime(value)`              | `{ date: IsoDate, time: IsoTime } \| null` |
| `formatIsoDateTime(date, time)`        | `IsoDateTime`                              |

### Math

| Function                        | Returns              | Notes                                                                                             |
| ------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------- |
| `today(timeZone?)`              | `IsoDate`            | The current date in the machine's zone, or the given one. The only function that reads the clock. |
| `addDays(date, count)`          | `IsoDate`            |                                                                                                   |
| `addMonths(year, month, count)` | `{ year, month }`    | As in v0.                                                                                         |
| `addMonthsToDate(date, count)`  | `IsoDate`            | Clamps the day to the target month's length.                                                      |
| `daysInMonth(year, month)`      | `number`             |                                                                                                   |
| `weekday(date)`                 | `number`             | ISO weekday.                                                                                      |
| `isoWeek(year, month, day)`     | `{ weekYear, week }` | As in v0.                                                                                         |
| `weekOf(date)`                  | `IsoWeek`            |                                                                                                   |
| `monthOf(date)`                 | `IsoMonth`           |                                                                                                   |
| `weekRange(week)`               | `{ start, end }`     | Monday to Sunday of an ISO week.                                                                  |
| `monthRange(month)`             | `{ start, end }`     | First to last day.                                                                                |
| `weeksInYear(weekYear)`         | `52 \| 53`           |                                                                                                   |
| `compareDates(a, b)`            | `-1 \| 0 \| 1`       | String comparison, exported for readability.                                                      |
| `clampDate(date, min?, max?)`   | `IsoDate`            |                                                                                                   |
| `isDateInRange(date, range)`    | `boolean`            | Inclusive. An open end is unbounded.                                                              |
| `normalizeRange(range)`         | `DateRange`          | Swaps the ends if they are out of order.                                                          |

### Grids

```ts
interface CalendarMonthOptions {
  firstDayOfWeek?: number; // ISO weekday; default 1
  fixedWeeks?: boolean; // always six rows; default false
  today?: IsoDate; // passed in, never read from the clock
  min?: IsoDate;
  max?: IsoDate;
  isDateDisabled?: (date: IsoDate) => boolean;
}

interface CalendarDay {
  iso: IsoDate;
  year: number;
  month: number;
  day: number;
  weekday: number;
  outside: boolean; // belongs to a neighbouring month
  today: boolean;
  disabled: boolean; // outside min/max, or isDateDisabled said so
}

interface CalendarWeek {
  week: number;
  weekYear: number;
  iso: IsoWeek;
  days: CalendarDay[]; // exactly seven
}

interface CalendarMonth {
  year: number;
  month: number;
  iso: IsoMonth;
  weeks: CalendarWeek[];
}
```

| Function                               | Returns         | Notes                                                           |
| -------------------------------------- | --------------- | --------------------------------------------------------------- |
| `calendarMonth(year, month, options?)` | `CalendarMonth` | A month as rows of full weeks. As in v0, plus the `iso` fields. |

A row's week number comes from its Thursday, so it is well defined for any
first day of the week.

### Locale helpers

| Function                                    | Returns    | Notes                                                            |
| ------------------------------------------- | ---------- | ---------------------------------------------------------------- |
| `firstDayOfWeek(locale?)`                   | `number`   | ISO weekday. Falls back to Monday where the platform cannot say. |
| `monthNames(locale?, style?)`               | `string[]` | Twelve names, January first. `style`: `long`, `short`, `narrow`. |
| `weekdayNames(locale?, style?, weekStart?)` | `string[]` | Seven names in grid order.                                       |

Displaying a date as text is the
[formatting engine](formatting.md)'s job.

## Disabled dates

`min`, `max` and `isDateDisabled` are the three ways to rule dates out, and
every date control accepts exactly these three props with these names.

- `min` and `max` are inclusive, and are written in the control's own value
  format: an `IsoDate` for a date control, an `IsoMonth` for a month
  control, an `IsoWeek` for a week control, an `IsoTime` for a time
  control, an `IsoDateTime` for a date-time control.
- `isDateDisabled` always receives an `IsoDate`. For a month it is asked
  about the first day of the month, for a week about its Monday, and the
  answer rules the whole unit in or out. One call per unit, and a rule
  written for dates works unchanged.
- `isDateDisabled` runs after the bounds and must be a pure function of the
  date.
- A date outside `min` and `max` is shown dimmed, cannot be chosen and
  cannot be reached with the keyboard: the grid's navigation stops at the
  bounds. A date ruled out by `isDateDisabled` inside the bounds can be
  focused and is announced as unavailable, but cannot be chosen, so a
  keyboard user can still cross it and hear why.
- A value that is already set and falls on a disabled date is kept and
  shown; whether that is an error is the consumer's validation.

## Changes from v0

- Parsers return `null` instead of `undefined`, matching the library's
  empty value.
- New: month, week, time and date-time parsing and formatting; `today`,
  `addDays`, `addMonthsToDate`, `weekday`, `weekOf`, `monthOf`, `weekRange`,
  `monthRange`, `weeksInYear`, `compareDates`, `clampDate`,
  `isDateInRange`, `normalizeRange`; the `iso` fields on weeks and months;
  the `DateRange` type.
- Unchanged: `calendarMonth`, `addMonths`, `daysInMonth`, `isoWeek`,
  `formatIsoDate`, `formatIsoWeek`, `firstDayOfWeek`, `monthNames`,
  `weekdayNames`.

## Decisions

- **ISO strings in and out, no `Date` objects in the API.** Carried over
  from v0. A `Date` carries a time zone and a time that a calendar date
  does not have, which is where off-by-one-day bugs come from.
- **No time zones.** A date picker picks a calendar date. Zoned date-times
  are an application concern.
- **`today` is passed in to grids** so the engine stays pure and testable.
- **Gregorian, ISO weeks.** The week picker's value is an ISO week, so the
  week numbers shown are always ISO weeks, whatever the first day of the
  week is.
- **Strings compare as dates.** That is why the year range stops at 9999.

Corrections made while building (D30):

- **A value that cannot be read gives nothing, and nothing throws.** A
  function that returns a date gives an empty string, and one that returns a
  number gives `NaN`, for a malformed value and for one outside the years 0100
  to 9999.
- **`parseIsoTime` gives `second: 0` for a time that names none,** and
  `formatIsoTime` writes seconds only when it is given some. A control that
  shows no seconds leaves the ones a value has alone.
- **A row of a month is numbered by its Thursday,** whatever day the rows
  start on. That is the ISO week most of its days are in.
- **`firstDayOfWeek` asks `getWeekInfo()`, then the `weekInfo` getter engines
  had first,** and answers Monday when neither says, and for a locale that
  cannot be read.
- **`today()` takes a time zone.** Without one it is the machine's day. It is
  the one function whose result depends on where it runs.

## Acceptance checklist

- [x] Every parser round-trips with its formatter and rejects malformed
      and non-existent values.
- [x] ISO week numbers are right around every new year from 2020 to 2035,
      including 53-week years.
- [x] `calendarMonth` returns four to six rows naturally and six with
      `fixedWeeks`, for every first day of the week.
- [x] `addMonthsToDate` clamps (31 January plus one month is the last day
      of February).
- [x] `min`, `max` and `isDateDisabled` mark days disabled as specified.
- [x] No function's result changes with the machine's time zone, except
      `today()`.
- [x] `firstDayOfWeek` returns Monday for `da` and Sunday for `en-US`, and
      Monday when the platform has no week information.

## Open questions

| #   | Question                                           | Leaning                                                                                          |
| --- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| CA1 | Should seconds be supported in time values in 1.0? | Parse and format them; the 1.0 time controls show them only when asked (`granularity="second"`). |
