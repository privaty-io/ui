# TimeInput

Status: Built (2026-12-04) · Tier 1.0 · Phase 5 · v0: new

## Purpose

Typed entry of a time of day, in hour and minute segments (and seconds and
AM/PM where they apply), with no popup. It replaces the native time input,
so it looks and behaves the same in every browser.

It is the time counterpart of [`DateInput`](./date-input.md) and uses the
same segmented entry. This spec describes what is specific to time.

Use something else when:

| Need                                     | Use                                                              |
| ---------------------------------------- | ---------------------------------------------------------------- |
| Typed entry plus a list of times to pick | [`TimePicker`](./time-picker.md)                                 |
| A date                                   | [`DateInput`](./date-input.md), [`DatePicker`](./date-picker.md) |
| A date and a time                        | `DateTimePicker` (tier 1.x)                                      |
| A length of time (2 h 30 min)            | `NumberInput`. A time of day is not a duration.                  |

## Anatomy

`TimeInput` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts (root,
`field.label`, `field.marker`, `field.description`, `field.error`) plus:

| Part       | `data-ui`             | Element                    | Notes                                                                                                                                                                                                                        |
| ---------- | --------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Root       | `time-input`          | `<div>`                    | The field wrapper. Takes `class`.                                                                                                                                                                                            |
| Control    | `time-input.control`  | `<div>`                    | The box.                                                                                                                                                                                                                     |
| Leading    | `time-input.leading`  | wrapper                    | The `icon` or `leading` content.                                                                                                                                                                                             |
| Input      | `time-input.input`    | `<div role="group">`       | Holds the segments. The target element.                                                                                                                                                                                      |
| Segment    | `time-input.segment`  | `<span role="spinbutton">` | One per segment: `hour`, `minute`, `second` (with `granularity="second"`) and `day-period` (with a 12-hour cycle); `data-segment` says which. Editable, as in [`DateInput`](./date-input.md#segments-are-editable-elements). |
| Literal    | `time-input.literal`  | `<span>`                   | The separators between segments. Hidden from assistive technology.                                                                                                                                                           |
| Trailing   | `time-input.trailing` | wrapper                    | The `trailing` content.                                                                                                                                                                                                      |
| Clear      | `time-input.clear`    | `<button>`                 | Only when clearable and at least one segment is filled. Not a tab stop.                                                                                                                                                      |
| Form input | —                     | `<input hidden>`           | Only when `name` is given.                                                                                                                                                                                                   |

## API

### Types

`IsoTime` comes from the [calendar engine](../engines/calendar.md).
`TimeGranularity` (`"minute" | "second"`) and `HourCycle` (`12 | 24`) are
shared types from
[conventions §3](../../conventions.md#shared-types), used by every control
that shows a time.

```ts
interface TimeInputDetail {
  /** Some segments are filled and some are not; the value is `null`. */
  incomplete: boolean;
  /** The value is outside `min` and `max`. */
  unavailable: boolean;
}
```

### Props

Rest props go to the input group (`time-input.input`).

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `icon`, `leading`, `trailing`, `class`, `classes`,
`ref`. No `placeholder`.

**Its own:**

| Prop           | Type              | Default         | Notes                                                                                                          |
| -------------- | ----------------- | --------------- | -------------------------------------------------------------------------------------------------------------- |
| `value`        | `IsoTime \| null` | `null`          | Bindable. Written as `HH:mm`, or `HH:mm:ss` with `granularity="second"`. `null` until every segment is filled. |
| `defaultValue` | `IsoTime \| null` | initial value   | Reset target.                                                                                                  |
| `granularity`  | `TimeGranularity` | `"minute"`      | The smallest unit shown and written.                                                                           |
| `hourCycle`    | `HourCycle`       | from the locale | 12-hour with a day-period segment, or 24-hour.                                                                 |
| `step`         | `number`          | `1`             | Minutes. What `ArrowUp` and `ArrowDown` move the minute segment by. Does not limit typing.                     |
| `min`          | `IsoTime`         | —               | Earliest time. See [Bounds](#bounds).                                                                          |
| `max`          | `IsoTime`         | —               | Latest time.                                                                                                   |
| `clearable`    | `boolean`         | `!required`     | Shows a clear button while anything is filled in.                                                              |

### Snippets

`leading` and `trailing`, per the field contract.

### Callbacks

| Callback        | Arguments                  | Notes                                        |
| --------------- | -------------------------- | -------------------------------------------- |
| `onvaluechange` | `(value, TimeInputDetail)` | As [`DateInput`](./date-input.md#callbacks). |
| `onvaluecommit` | `(value, TimeInputDetail)` | As [`DateInput`](./date-input.md#callbacks). |

### Exported methods

| Method    | Notes                                                    |
| --------- | -------------------------------------------------------- |
| `focus()` | Focuses the first empty segment, else the first segment. |

## Behavior

### Segments

Segmented entry as in [`DateInput`](./date-input.md#segments): one tab
stop, digits fill and advance, arrows step and wrap, `Backspace` and
`Delete` clear, pasting replaces everything. Auto-advance stops at the
last segment and never moves focus out of the control. Segments are
editable elements with editing taken over by the control, with everything
that follows from that
([`DateInput`](./date-input.md#segments-are-editable-elements)). What is
specific to time:

- **Order and separators** come from the locale: `HH:mm`, `h:mm a`, and
  for some locales the day period first.
- **Hour.** In a 24-hour cycle: 00 to 23, complete after two digits or
  after a first digit of 3 to 9. In a 12-hour cycle: 1 to 12, complete
  after two digits or after a first digit of 2 to 9; `00` is read as 12.
- **Minute and second.** 00 to 59, complete after two digits or after a
  first digit of 6 to 9.
- **Day period.** One segment with the locale's two values (AM and PM in
  English). `ArrowUp` and `ArrowDown` switch between them. Typing the
  first letter that tells them apart sets it. On a coarse pointer each
  press on the segment switches it, because a numeric on-screen keyboard
  has no letters.
- **Stepping.** The hour and second segments step by one. The minute
  segment steps to the next or previous multiple of `step`. Nothing
  carries: 59 wraps to 00 without changing the hour, and 11 PM wraps
  without changing the day period.
- **Empty segments** start, on the first arrow press, from the current
  hour and day period; minutes and seconds start from 00.
- **Midnight and noon.** 12:00 AM is `00:00`; 12:00 PM is `12:00`.
- **Pasting** accepts an ISO time, a time in the locale's format, and an
  ISO date-time, of which the time is taken
  ([formatting engine](../engines/formatting.md#parsing-pasted-text)).
  Seconds in the pasted text are dropped with `granularity="minute"`.
  Anything else changes nothing. Paste and copy rely on the segments being
  editable, as in `DateInput`.

### Complete and incomplete

As [`DateInput`](./date-input.md#complete-and-incomplete): `value` is a
time only while every shown segment is filled, and a half-typed control is
marked `data-incomplete` and reported as `incomplete`.

- A value that carries seconds, given to a control with
  `granularity="minute"`, is shown without them and left untouched until
  the user edits it. From then on the value is written as `HH:mm`.
- A value without seconds, given to a control with `granularity="second"`,
  is shown with `00` seconds.

### Bounds

`min` and `max` do not restrict typing. A complete time outside them is
kept, marked `data-unavailable` and reported as `unavailable`; the control
shows no error of its own (see
[`DateInput`](./date-input.md#bounds)).

When `min` is later than `max`, the allowed span crosses midnight: with
`min="22:00"` and `max="06:00"`, 23:30 is inside and 12:00 is outside.

### States, floating label, small screens

As [`DateInput`](./date-input.md#states). The label stays floated
permanently.

Focusing a number segment is meant to raise the numeric on-screen
keyboard, through the same editable-element mechanism as `DateInput`. The
day-period segment has no input mode that fits (a numeric keyboard has no
letters), which is why a press switches it. Both are device tests; see
[`DateInput`](./date-input.md#to-verify-when-building).

## Keyboard

Each segment follows the ARIA spinbutton pattern.

| Key                       | Action                                                                       |
| ------------------------- | ---------------------------------------------------------------------------- |
| Digits                    | Fill the segment; move on when it is complete.                               |
| `ArrowUp`, `ArrowDown`    | Step the segment, wrapping. Minutes move by `step`; the day period switches. |
| `PageUp`, `PageDown`      | Larger steps: 3 hours, 15 minutes, 15 seconds.                               |
| `Home`, `End`             | The segment's lowest or highest value.                                       |
| `ArrowLeft`, `ArrowRight` | Previous or next segment. Stops at the ends.                                 |
| Separator characters      | Next segment, when the current one has content.                              |
| Letters                   | On the day period: sets the value that starts with the letter.               |
| `Backspace`               | Removes the last digit; on an empty segment, moves to the previous one.      |
| `Delete`                  | Empties the segment.                                                         |
| `Enter`                   | Commits the value, then submits the owning form.                             |
| `Tab`, `Shift+Tab`        | Leaves the control.                                                          |

## Accessibility

As [`DateInput`](./date-input.md#accessibility): a group named by the field
label, holding spinbutton segments named "Hour, Opens at" and so on, with
`aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext`,
`aria-required`, `aria-invalid` and `aria-readonly` on the segments.

- The group is described by the description and error; the error is also
  referenced from the first segment
  ([field engine](../engines/field.md#groups)).
- The clear button has a name from config and is not a tab stop; clearing
  by keyboard is `Backspace` and `Delete` in the segments, exposed through
  `aria-keyshortcuts`.
- In a 12-hour cycle the hour's `aria-valuetext` includes the day period
  when it is set ("3 PM"). Every other segment that has a value says its
  number there: without it VoiceOver read an hour of 7 as "54.5%", its
  place between 1 and 12.
- The day period is a spinbutton with two values and their text as
  `aria-valuetext`.

## Forms

- With a `name`, a hidden input carries the value as `HH:mm`, or
  `HH:mm:ss` with `granularity="second"`. An empty or incomplete control
  submits an empty string.
- `disabled`, `readonly`, reset, `Enter` and `form` as in
  [`DateInput`](./date-input.md#forms).

## Styling hooks

**Attributes**: `data-ui` on every part. On the root: `data-field`,
`data-size`, `data-filled` (a complete time), `data-incomplete` and
`data-unavailable` (neither has an ARIA or native equivalent on the root).
On a segment: `data-segment` (`hour`, `minute`, `second` or `day-period`)
and `data-placeholder` while it is empty.

**Recipe** (`recipes.timeInput`): `base`; `sizes.sm` / `md` / `lg`; and
under `parts`: `control`, `leading`, `input`, `segment`, `literal`,
`trailing`, `clear`.

Draws on the shared `field` and `control` recipes.

**Component tokens**: none.

## Configuration

- `defaults.TimeInput` — default props.
- Labels (`labels.timeInput`): placeholders `hour` ("hh"), `minute`
  ("mm"), `second` ("ss"), `dayPeriod` ("--"); segment names `hourLabel`
  ("Hour"), `minuteLabel` ("Minute"), `secondLabel` ("Second"),
  `dayPeriodLabel` ("AM/PM"); `empty` ("Empty"); `clear` ("Clear").
- Icons: `close`.
- Segment order, separators, the default hour cycle and the day-period
  strings come from the locale in config.

## Usage sketches

```svelte
<TimeInput label="Opens at" bind:value={opens} name="opens" />

<TimeInput label="Start" bind:value={start} step={15} min="08:00" max="18:00" />

<TimeInput label="Logged at" bind:value={logged} granularity="second" hourCycle={24} />
```

## Decisions

- **Segments, as for dates.** The native time input cannot be styled and
  its segments, cycle and picker differ per browser and device.
- **`granularity`** is an enumeration, because a third value (`"hour"`)
  is conceivable. It decides both what is shown and what is written, so a
  form never receives seconds it did not ask for. Its type,
  `TimeGranularity`, is shared with `TimePicker` and `DateTimePicker`, so
  it lives in the conventions and is not prefixed.
- **`hourCycle` is `12 | 24`** (the shared `HourCycle`). `Intl`
  distinguishes four cycles; the two extra ones (hours 0 to 11, and 1 to 24) are not used by the locales the library targets, and a number is
  easier to read than `"h23"`.
- **`step` moves, it does not validate.** In HTML `step` also makes other
  values invalid. Here typing stays free; if only quarter hours are
  allowed, that is the consumer's validation.
- **Stepping does not carry**, as in `DateInput`.
- **A span across midnight** is expressed by `min` later than `max`, as in
  native time inputs, instead of an extra prop.
- **Wall-clock times only.** No time zone and no date; a zoned instant is
  an application concern ([calendar engine](../engines/calendar.md)).

Corrections made while building (D30):

- **The segment engine is `DateInput`'s.** What is corrected in [its
  spec](./date-input.md#decisions) holds here: when a segment is editable,
  what `beforeinput` refuses, read-only, `Enter`, reset and the clipboard.
- **The day period is `data-segment="day-period"`,** a spinbutton of two
  values whose text is the locale's. It has no numeric input mode, so on a
  coarse pointer a tap switches it.
- **An empty hour starts from this hour for an arrow, and empty minutes from
  zero.**
- **Midnight and noon are shown as twelve on twelve hours,** and switching the
  day period leaves the hour as it is shown.
- **A value is not rewritten to fit the control.** One without seconds in a
  control that shows them is shown with `00` and stays as it came until it is
  edited, as one with seconds does in a control that shows none.
- **`form` is a prop,** added on 2026-12-06 with
  [`DateInput`](./date-input.md#decisions)'s: outside its form's element
  the control was not in the form's data.

## Acceptance checklist

- [x] Renders per the field contract; the `id` lands on the input group.
- [x] Segment order, separators and the default hour cycle follow the
      locale for `da`, `en-US`, `en-GB`, `de` and `ja`; `hourCycle`
      overrides it.
- [x] Every row of the key table behaves as written; the control is one
      tab stop.
- [x] Early completion of hour, minute and second segments in both
      cycles; `00` in a 12-hour hour becomes 12.
- [x] 12:00 AM writes `00:00`; 12:00 PM writes `12:00`.
- [x] The minute segment steps to multiples of `step` and wraps without
      changing the hour.
- [x] `granularity="second"` shows, writes and submits seconds; a value
      with seconds in a minute control is untouched until edited.
- [x] `value` is `null` until complete; change, commit and `incomplete`
      behave as in `DateInput`.
- [x] A time outside `min` and `max` is kept and reported, including a
      span across midnight.
- [x] Day period: arrows, letters, and press-to-switch on a coarse
      pointer.
- [x] Pasting an ISO time, a localized time and an ISO date-time (taking
      its time); paste and copy reach the focused segment in Chromium,
      Firefox and WebKit.
- [x] Completing the last segment keeps focus on it.
- [x] Hidden input submits the documented string; reset restores the
      reset target; `Enter` submits the form.
- [ ] Spinbutton wiring checked with a screen reader in each supported
      browser; the error is read when focus enters the first segment.
      Each segment's role, name, value and text are tested, and so is the
      error being described by the first segment. Heard on GitHub's runners on
      2026-12-05, under VoiceOver with WebKit and NVDA with Chromium and with
      Firefox: the group with its label and description, each segment by its
      name and the label ("Hour Opens at, spin button"), its value as it is
      stepped, and the day period ("PM"). An error has not been heard.
- [ ] Numeric on-screen keyboard on iOS and Android, also with a keyboard
      that composes its input; no native picker.
      The segments ask for a numeric keyboard, and text an input method
      composed is tested with events a test made. No phone has typed into it.
- [ ] VoiceOver on iOS and TalkBack: a time can be typed digit by digit,
      a segment adjusted with the reader's increment and decrement
      gesture, and the day period switched.
      Not tried: no test browser has a screen reader.
- [x] Floating label is always floated.
- [x] Same height as `TextInput` at each size; light and dark; both
      densities.
- [x] Server-renders the value in the configured locale and hydrates
      without warnings.

## Open questions

| #   | Question                                                                                            | Leaning                                                                                      |
| --- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| TI1 | In a 12-hour cycle, should typing 13 to 23 be converted (15 becomes 3 PM) instead of starting over? | Yes, if it proves predictable in the playground; otherwise keep the general start-over rule. |
| TI2 | Is `granularity="hour"` needed (whole hours only)?                                                  | Not in 1.0. A `Select` of hours covers it.                                                   |
