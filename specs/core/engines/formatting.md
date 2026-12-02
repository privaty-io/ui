# Formatting engine

Status: Approved · Tier 1.0 · Phase 2 · v0: new

Turns locale-independent values into what the user sees, and what the user
types back into values. Everything goes through the platform's `Intl` APIs;
no locale data is bundled
([conventions §13](../../conventions.md#13-language-and-formats)).

The locale is `locale` from [config](../foundations/config.md). Every
function also accepts an explicit locale.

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
- Accepts both the locale's minus sign and the ASCII hyphen.
- Accepts a currency symbol, code or percent sign matching the options,
  anywhere `Intl` would put it, and ignores it.
- The "other" separator is tolerated where it is unambiguous. In a locale
  whose decimal separator is a comma, text with a single period and no
  comma is read with the period as the decimal separator, unless exactly
  three digits follow it; then it is the locale's grouping separator
  (`1.5` is 1.5, `1.500` is 1500). The mirror rule applies to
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

## Acceptance checklist

- [ ] `parseNumber(formatNumber(x, o), o)` is `x` (to the displayed
      precision) for decimal, percent and currency styles in `da`, `en-US`,
      `de`, `fr` and `en-IN`.
- [ ] The separator leniency rules behave as written, with tests for the
      ambiguous three-digit case.
- [ ] Partial input returns `null` without throwing.
- [ ] Date segment order and separators are right for `da`, `en-US`,
      `en-GB`, `de`, `sv` and `ja`.
- [ ] The hour cycle follows the locale and the override.
- [ ] Pasting an ISO string and a locale-formatted string both work;
      garbage leaves the value unchanged.
- [ ] Formatting an empty or malformed value returns an empty string.
- [ ] Server and client output are identical for a fixed locale.

## Open questions

| #   | Question                                                                              | Leaning                                                                             |
| --- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| FM1 | Should relative time ("3 minutes ago") be added, for timestamps in tables and toasts? | Not in 1.0. It needs a ticking clock and server/client agreement; add it on demand. |
