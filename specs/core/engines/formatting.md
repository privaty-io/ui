# Formatting engine

Status: Built (2026-12-04) · Tier 1.0 · Phase 2 · v0: new

Turns locale-independent values into what the user sees, and what the user
types back into values. Everything goes through the platform's `Intl` APIs;
no locale data is bundled
([conventions §13](../../conventions.md#13-language-and-formats)).

The locale is `locale` from [config](../foundations/config.md) where there
is a component to ask: while one initializes or renders. A function called
anywhere else (an event handler, a module, a server endpoint) cannot see
config and uses the runtime's own locale. Every function accepts an
explicit locale, which is what such a caller passes.

**Built so far (2026-12-02): numbers.** The date and time functions, the
segments and the parsing of pasted dates are built with the calendar
engine in phase 5, which is where their values come from.

## Public functions

| Function                                | Returns          | Notes                                                                                                                                        |
| --------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `formatNumber(value, options?)`         | `string`         | `options` are `Intl.NumberFormatOptions` plus `locale`.                                                                                      |
| `parseNumber(text, options?)`           | `number \| null` | The inverse of `formatNumber` for the same options, for decimal, percent and currency styles in standard notation. `null` when not a number. |
| `formatDate(isoDate, options?)`         | `string`         | `options.dateStyle` and friends, plus `locale`. Default: the locale's short numeric date.                                                    |
| `formatTime(isoTime, options?)`         | `string`         | Honors `hourCycle`.                                                                                                                          |
| `formatDateTime(isoDateTime, options?)` | `string`         |                                                                                                                                              |
| `formatMonth(isoMonth, options?)`       | `string`         | "March 2026".                                                                                                                                |
| `formatWeek(isoWeek, options?)`         | `string`         | Uses `labels.calendar.weekOf` ("Week 12, 2026").                                                                                             |
| `formatDateRange(start, end, options?)` | `string`         | Collapses shared parts ("3–7 Mar 2026") where `Intl` supports it.                                                                            |

Inputs are the ISO strings from
[the calendar engine](calendar.md#value-formats). An empty or malformed
input returns an empty string; formatting never throws.

## Numbers

Display:

- Grouping and decimal separators, digits, percent and currency placement
  all follow the locale and the given `Intl.NumberFormatOptions`.
- With equal minimum and maximum fraction digits in the options, every
  value shows the same number of fraction digits, so a column of numbers
  aligns. The defaults do not guarantee that.

Parsing what was typed:

- Accepts the locale's decimal separator and ignores its grouping
  separator and any whitespace, including the narrow and non-breaking
  spaces `Intl` produces.
- Accepts the locale's minus sign, the ASCII hyphen and U+2212, in front
  of the number or behind it. With `currencySign: "accounting"`,
  parentheses make the number negative.
- Accepts the currency of the options as its symbol, its code or its name,
  in any letter case and with or without a final period ("kr." and "kr"),
  and the percent sign of a percent format, anywhere in the text, and
  ignores them. A symbol of another format is not a number: "12 %" is
  `null` for a decimal format.
- An apostrophe is ignored as grouping where the locale groups with one or
  with a space.
- The "other" separator is tolerated where it is unambiguous. In a locale
  whose decimal separator is a comma, text with a single period and no
  comma is read with the period as the decimal separator, unless it can
  only be grouping: exactly three digits follow it, and one to three
  digits that do not start with a zero come before it (`1.5` is 1.5,
  `1.500` is 1500, `0.500` is 0.5, `1234.500` is 1234.5). Several of the
  other separator are grouping (`1.234.567`). The mirror rule applies to
  period-decimal locales and commas.
- Percent style: `"12"` and `"12 %"` both parse to `0.12`.
- Returns `null` for anything that is not a complete number. Partial input
  (`"-"`, `"1,"`) is not an error while typing; it is simply not yet a
  number.
- Digits other than Latin digits are parsed if the locale's numbering
  system uses them; display uses the locale's numbering system.

Rounding and limits (`min`, `max`, `step`, fraction digits) are the
[`NumberInput`](../components/number-input.md)'s concern, not the parser's.

## Dates and times

Display:

- Month and weekday names, their order, separators and the hour cycle come
  from the locale.
- Dates are plain calendar dates with no time zone: formatting an ISO date
  shows that date in every time zone.
- Times are wall-clock times with no zone.

### Segments

The segmented controls ([`DateInput`](../components/date-input.md),
[`TimeInput`](../components/time-input.md)) are built from this engine's
description of a format:

- **Order and separators** come from the locale: `dd/mm/yyyy`, `mm/dd/yyyy`,
  `yyyy-mm-dd`, with the locale's literal characters between segments.
- **Segment kinds**: `day`, `month`, `year`, `week`, `hour`, `minute`,
  `second`, `dayPeriod`. `Intl` has no week format, so the order and
  literals of a week field (`Week 12, 2026`) come from a label pattern in config
  instead of the locale ([`WeekPicker`](../components/week-picker.md)).
- **Hour cycle**: 12 or 24 hours from the locale, overridable by a
  `hourCycle` prop on the control. A 12-hour format has a `dayPeriod`
  segment whose two values are the locale's own strings.
- **Placeholders** for empty segments come from config
  (`labels.dateInput.day`: `"dd"`, and so on), so they can be translated.
- **Month is numeric** in segmented entry, whatever the locale's long
  format is.
- **Date and time together.** In a control that holds both, the date
  segments come first and the literal between the two groups is the
  locale's own (a comma and a space in English).
- Each segment has a minimum, maximum and current value, and the engine
  says how many digits complete it, so a control knows when to advance to
  the next segment.

### Parsing pasted text

Pasting into a segmented control parses the text as a whole:

1. An ISO string of the control's kind is accepted as is.
2. Otherwise the text is read in the locale's segment order, with any
   non-digit separators.
3. Two-digit years are read into the hundred years ending 20 years from
   today.
4. A control may also accept an ISO string of a neighbouring kind and
   convert it: a full date pasted into a month or week control gives the
   month or week that contains it, a date alone replaces the date part of a
   date-time, an ISO interval fills both ends of a range. Each such control
   lists what it accepts.
5. Anything else is rejected and the control's value is left unchanged.

## Not included

- Relative times ("3 minutes ago"), durations, units, lists and plurals.
  Labels that need a count are functions in config.
- Time zones and zoned date-times.
- Non-Gregorian calendars. The locale's calendar preference is ignored and
  the Gregorian calendar is used, since every value is an ISO string.

## Server rendering

The same locale and value give the same string on server and client only
if both runtimes carry the same `Intl` data, which the library cannot
guarantee. `locale` must be set explicitly for server rendering
([config](../foundations/config.md#server-rendering)); tests compare server
and client output for each supported locale on the runtime pairs in the
test matrix; and where a pair still differs, the client's text replaces the
server's on hydration instead of raising a mismatch.

## Decisions

- **Formatting is public.** A table cell or a read-only view should show a
  number or date exactly as the matching input does.
- **`parseNumber` is the inverse of `formatNumber`**, not a general number
  guesser. What the control displayed is always parseable.
- **Lenient about the "other" decimal separator** in the unambiguous cases,
  because people type on numeric keypads that only have a period.
- **Numeric months in entry.** Typing a month name cannot be made
  predictable across locales.
- **Gregorian only**, because values are ISO dates.
- **The config locale is read only where a component is.** A plain
  function cannot see component context, as with `cn` in
  [utilities](../foundations/utilities.md). Corrected on 2026-12-02; the
  spec said the locale is the config's, without the limit.
- **`formatNumber` returns an empty string for `null`, `undefined` and
  `NaN`**, so a table cell can pass a missing value straight in.
- **The three-digit rule looks at both sides of the separator.** As first
  written, `0.500` in a comma-decimal locale was 500 and `1234.500` was
  1234500; neither can be grouping.
- **The symbols of a format are read off what `Intl` writes for it** (the
  separators, the digits, the minus sign, the currency as symbol, code and
  name), once per locale and format, and kept. Nothing is listed by hand.
- **Numbers are built in phase 2 and dates in phase 5.** The date
  functions take the calendar engine's values, which do not exist yet.

Corrections made while building (D30):

- **The date functions take the calendar engine's values, never a `Date`.**
  `formatDate`, `formatTime`, `formatDateTime`, `formatMonth`, `formatWeek`
  and `formatDateRange` read `"2026-03-07"`, `"14:30"`, `"2026-03"` and
  `"2026-W12"`, and format in UTC, so no result changes with the machine's
  time zone.
- **`formatWeek` writes by a label.** `Intl` has no format for a week. Where a
  component is, the label is `labels.calendar.weekOf`; anywhere, it is the
  `label` option; with neither the text is English ("Week 12, 2026").
- **`formatDateRange` writes what its two dates share once** ("Mar 3 – 7,
  2026"), with `Intl`'s own range format. A range with one end is an empty
  string.
- **The segments of a format are read off what `Intl` writes for it,** as the
  symbols of a number are: their order, the text between them, the hour cycle
  and the words for the two halves of the day. Nothing is listed by hand.
- **Pasted text is read as a whole.** An ISO string of the control's kind is
  taken as it is, an ISO string of a neighbouring kind is converted (a
  date-time gives its date, a date gives its month or its week), and anything
  else is read as numbers in the order the locale writes them. What cannot be
  read is `null`, and the control keeps what it has.
- **A year of one or two digits is read into the hundred years that end twenty
  years after today.** `26` is 2026 and `89` is 1989, in 2026.
- **One table for dates, as for numbers.** What the date functions and the
  segment orders give for six locales is written down once and checked in Node
  and in the three browsers, so that a page a server rendered does not change
  as it hydrates.

## Acceptance checklist

- [x] `parseNumber(formatNumber(x, o), o)` is `x` (to the displayed
      precision) for decimal, percent and currency styles in `da`, `en-US`,
      `de`, `fr` and `en-IN`.
- [x] The separator leniency rules behave as written, with tests for the
      ambiguous three-digit case.
- [x] Partial input returns `null` without throwing.
- [x] Date segment order and separators are right for `da`, `en-US`,
      `en-GB`, `de`, `sv` and `ja`.
- [x] The hour cycle follows the locale and the override.
- [x] Pasting an ISO string and a locale-formatted string both work;
      garbage leaves the value unchanged.
- [x] Formatting an empty or malformed value returns an empty string.
- [x] Server and client output are identical for a fixed locale. (One
      table of numbers and their text, and one of dates, times and segment
      orders, is checked in Node 26 and in Chromium, Firefox and WebKit.)

## Open questions

| #   | Question                                                                              | Leaning                                                                             |
| --- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| FM1 | Should relative time ("3 minutes ago") be added, for timestamps in tables and toasts? | Not in 1.0. It needs a ticking clock and server/client agreement; add it on demand. |
