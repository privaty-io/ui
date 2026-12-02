# DateTimePicker

Status: Approved · Tier 1.x · Phase 6 · v0: new

## Purpose

A date and a time of day in one field: date segments and time segments in
one box, plus a button that opens a calendar for the date part. The value
is one string, so a form gets one field instead of two that have to be
joined.

`DateTimePicker` is a [`DatePicker`](./date-picker.md) whose box also holds
the segments of a [`TimeInput`](./time-input.md). This spec only describes
what the combination adds.

Use something else when:

| Need                                            | Use                                                                                                                     |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Only a date, or only a time                     | [`DatePicker`](./date-picker.md), [`TimePicker`](./time-picker.md)                                                      |
| A date and a time that are validated separately | A `DatePicker` and a `TimePicker` side by side                                                                          |
| A start and an end                              | [`DateRangePicker`](./date-range-picker.md)                                                                             |
| An instant in a time zone                       | Application code around this control. Values here are wall-clock ([calendar engine](../engines/calendar.md#decisions)). |

## Anatomy

`DateTimePicker` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts (root,
`field.label`, `field.marker`, `field.description`, `field.error`) plus:

| Part         | `data-ui`                       | Element                    | Notes                                                                                                                             |
| ------------ | ------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Root         | `date-time-picker`              | `<div>`                    | The field wrapper. Takes `class`.                                                                                                 |
| Control      | `date-time-picker.control`      | `<div>`                    | The box.                                                                                                                          |
| Leading      | `date-time-picker.leading`      | wrapper                    | The `icon` or `leading` content.                                                                                                  |
| Input        | `date-time-picker.input`        | `<div role="group">`       | Holds all segments. The target element.                                                                                           |
| Segment      | `date-time-picker.segment`      | `<span role="spinbutton">` | The segments of [`DateInput`](./date-input.md#anatomy), then those of [`TimeInput`](./time-input.md#anatomy). Editable, as there. |
| Literal      | `date-time-picker.literal`      | `<span>`                   | The separators. The one between the date group and the time group carries `data-literal="date-time"`.                             |
| Trailing     | `date-time-picker.trailing`     | wrapper                    | The `trailing` content.                                                                                                           |
| Clear        | `date-time-picker.clear`        | `<button>`                 | Only when clearable and a segment is filled. Not a tab stop.                                                                      |
| Button       | `date-time-picker.button`       | `<button>`                 | The calendar button. Opens and closes the popup. A tab stop.                                                                      |
| Popup        | `date-time-picker.popup`        | `<div>`                    | Top layer. Anchored panel, or the content of a bottom sheet. Holds a `Calendar`.                                                  |
| Footer       | `date-time-picker.footer`       | `<div>`                    | Only with `todayButton`, the `footer` snippet, or in the sheet when clearable.                                                    |
| Today        | `date-time-picker.today`        | `<button>`                 | Only with `todayButton`.                                                                                                          |
| Clear action | `date-time-picker.clear-action` | `<button>`                 | Sheet presentation only, when clearable and anything is set.                                                                      |
| Form input   | —                               | `<input hidden>`           | Only when `name` is given.                                                                                                        |

In the sheet presentation the chrome (backdrop, handle, heading, close
button) is the [`Sheet`](./sheet.md)'s, with the sheet's part names, as in
[`DatePicker`](./date-picker.md#anatomy).

## API

### Types

`IsoDateTime` and `IsoDate` come from the
[calendar engine](../engines/calendar.md#value-formats); `TimeGranularity`
and `HourCycle` are the shared types from
[conventions §3](../../conventions.md#shared-types).

```ts
interface DateTimePickerDetail {
  /** Some segments are filled and some are not; the value is `null`. */
  incomplete: boolean;
  /** The value is outside `min` and `max`, or its date is ruled out. */
  unavailable: boolean;
}

type DateTimePickerCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "select"
  | "swipe";
```

### Props

Rest props go to the input group (`date-time-picker.input`).

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `icon`, `leading`, `trailing`, `class`, `classes`,
`ref`. No `placeholder`.

**From `DatePicker`**, unchanged: `isDateDisabled`, `clearable`,
`todayButton`, the calendar props (`visibleMonth`, `weekNumbers`,
`fixedWeeks`, `firstDayOfWeek`, `today`) and the overlay props with the
same defaults.

**From `TimeInput`**, unchanged: `granularity`, `hourCycle`, `step`
(default `1`).

**Its own:**

| Prop           | Type                  | Default       | Notes                                                                                                          |
| -------------- | --------------------- | ------------- | -------------------------------------------------------------------------------------------------------------- |
| `value`        | `IsoDateTime \| null` | `null`        | Bindable. `YYYY-MM-DDTHH:mm`, or with `:ss` when `granularity="second"`. `null` until every segment is filled. |
| `defaultValue` | `IsoDateTime \| null` | initial value | Reset target.                                                                                                  |
| `min`          | `IsoDateTime`         | —             | Earliest date-time. See [Bounds](#bounds).                                                                     |
| `max`          | `IsoDateTime`         | —             | Latest date-time.                                                                                              |

### Snippets

`leading`, `trailing`, `day` and `footer`, as on
[`DatePicker`](./date-picker.md#snippets).

### Callbacks

| Callback               | Arguments                                       | Notes                                                                                         |
| ---------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `onvaluechange`        | `(value, DateTimePickerDetail)`                 | Whenever `value` changes, from typing or from a pick.                                         |
| `onvaluecommit`        | `(value, DateTimePickerDetail)`                 | As [`DateInput`](./date-input.md#callbacks); and at once for a pick that completes the value. |
| `onopenchange`         | `(open, { reason: DateTimePickerCloseReason })` |                                                                                               |
| `onvisiblemonthchange` | `(month, {})`                                   | From the calendar.                                                                            |

### Exported methods

| Method    | Notes                                                    |
| --------- | -------------------------------------------------------- |
| `focus()` | Focuses the first empty segment, else the first segment. |

## Behavior

### One box, two groups

- The box shows the date segments, then the time segments, joined by the
  literal the locale puts between a date and a time
  ([formatting engine](../engines/formatting.md#segments)).
- It is one control. All segments together are one tab stop, and the
  calendar button is the next. `ArrowLeft` and `ArrowRight` move through
  all segments in order, and completing the last date segment moves on to
  the first time segment. Completing the last time segment leaves focus
  where it is.
- Each group behaves exactly as in [`DateInput`](./date-input.md#segments)
  and [`TimeInput`](./time-input.md#segments): filling, stepping, wrapping
  without carrying, impossible days, two-digit years, the day period.
  Stepping the hour past midnight does not change the date.
- **Pasting** replaces the whole value when the text is a date-time (ISO,
  with `T` or a space, or the locale's format). A date alone replaces the
  date group and a time alone the time group; the other group is left as
  it is. Anything else changes nothing
  ([formatting engine](../engines/formatting.md#parsing-pasted-text)).

### Complete and incomplete

- `value` is a date-time only while every shown segment of both groups is
  filled. In every other state it is `null`.
- A control with a complete date and no time (or the reverse) is
  _incomplete_, marked and reported as in
  [`DateInput`](./date-input.md#complete-and-incomplete). The control
  never invents the missing half: there is no implied midnight.
- Seconds in a value follow `granularity`, as in
  [`TimeInput`](./time-input.md#complete-and-incomplete).

### The popup

The popup is the `DatePicker`'s: a [`Calendar`](./calendar.md) for the date
part, opened by the calendar button or `Alt+ArrowDown` from any segment.

- The calendar's selection is the date in the date segments, whether or not
  the time is filled.
- **Choosing a day** fills the date segments and leaves the time segments
  untouched.
  - If the time is complete, `value` is written, `onvaluechange` and
    `onvaluecommit` fire, and with `closeOnSelect` the popup closes and
    focus returns to the field.
  - If the time is not complete, `value` stays `null`, nothing fires, the
    popup closes (with `closeOnSelect`) and focus goes to the first empty
    time segment, so the user carries on by typing the time.
- `todayButton` sets the date to today by the same rule. It does not set
  the time.
- Everything else about opening, closing and the footer is as in
  [`DatePicker`](./date-picker.md#behavior).

### Bounds

`min` and `max` are date-times, compared with the complete value.

- In the calendar, a day is ruled out when no time on it can be inside the
  bounds (days before the date of `min`, after the date of `max`), or when
  `isDateDisabled` says so. The first and last day stay available.
- In the field, typing is not restricted. A complete value outside the
  bounds, or on a ruled-out date, is kept, marked `data-unavailable` and
  reported as `unavailable`; the control shows no error of its own
  ([`DateInput`](./date-input.md#bounds)).
- A bound written without a time is a development warning.

### States and floating label

As [`DatePicker`](./date-picker.md#states). The label stays floated
permanently.

### Small screens and touch

As [`DatePicker`](./date-picker.md#small-screens-and-touch). After a pick
that leaves the time empty, the sheet closes and the hour segment takes
focus, which raises the numeric on-screen keyboard.

**Narrow containers.** When the box is too narrow for both groups on one
line, the time group wraps onto a second line under the date, and the box
grows taller. It never scrolls sideways inside the box and has no fixed
minimum width, so the whole value stays visible at a 320 CSS px viewport
([conventions §12](../../conventions.md#12-accessibility-baseline)). The
literal between the groups is not shown when they are on separate lines.

When `clearable` and anything is set, the sheet's footer offers a "Clear"
action (`date-time-picker.clear-action`, named by
`labels.dateTimePicker.clear`).

## Keyboard

**In the field**: every key of [`DateInput`](./date-input.md#keyboard) in
the date segments and of [`TimeInput`](./time-input.md#keyboard) in the
time segments, plus:

| Key                       | Action                                                                                      |
| ------------------------- | ------------------------------------------------------------------------------------------- |
| `ArrowLeft`, `ArrowRight` | Also cross between the date group and the time group.                                       |
| `Alt+ArrowDown`           | Opens the popup and moves focus to the active day.                                          |
| `Enter`                   | Commits, then submits the owning form.                                                      |
| `Tab`, `Shift+Tab`        | The segments are one tab stop and the calendar button is the next; then out of the control. |

**On the calendar button**

| Key              | Action                                                                  |
| ---------------- | ----------------------------------------------------------------------- |
| `Enter`, `Space` | Opens the popup and moves focus to the active day; closes it when open. |

**In the popup**: as [`DatePicker`](./date-picker.md#keyboard).

## Accessibility

- The input is one group named by the field label. Segments are
  spinbuttons named by their own label and the field's ("Hour, Starts
  at"), as in `DateInput` and `TimeInput`.
- The calendar button, the popup and their wiring are as in
  [`DatePicker`](./date-picker.md#accessibility): the button is a tab
  stop, the popover-presentation dialog is not modal (the recorded
  deviation), and in the sheet presentation the sheet is the only dialog.
- The error is referenced from the group and from the first segment.
- After a pick that leaves the time empty, focus lands on a time segment,
  whose name and "Empty" value tell a screen-reader user what is still
  missing.

## Forms

- With a `name`, a hidden input carries the value as `YYYY-MM-DDTHH:mm`
  (or with `:ss`), the string a native date-time input submits. An empty
  or incomplete control submits an empty string.
- `disabled`, `readonly`, reset and `Enter` as in
  [`DateInput`](./date-input.md#forms).

## Styling hooks

**Attributes**: as [`DatePicker`](./date-picker.md#styling-hooks).
`data-segment` takes the values of both inputs; `data-literal="date-time"`
marks the literal between the groups.

**Recipe** (`recipes.dateTimePicker`): `base`; `sizes.sm` / `md` / `lg`;
and under `parts`: `control`, `leading`, `input`, `segment`, `literal`,
`trailing`, `clear`, `button`, `popup`, `footer`, `today`, `clearAction`.

Draws on the shared `field`, `control` and `popup` recipes. In the sheet
presentation the surface and its chrome are styled by the shared `sheet`
recipe. The calendar inside is styled by `recipes.calendar`.

**Component tokens**: none.

## Configuration

- `defaults.DateTimePicker` — default props.
- Labels (`labels.dateTimePicker`): `open` ("Open calendar"), `today`
  ("Today"), `clear` ("Clear", for the clear button in the box and the
  Clear action in the sheet). Segment placeholders and names are
  `labels.dateInput`'s and `labels.timeInput`'s.
- Icons: `calendar`, `close`.

## Usage sketches

```svelte
<DateTimePicker label="Starts at" bind:value={startsAt} name="startsAt" required />

<DateTimePicker
  label="Pickup"
  bind:value={pickup}
  min="2026-03-07T08:00"
  max="2026-03-21T18:00"
  step={15}
  isDateDisabled={isHoliday}
/>

<!-- "Now" is the consumer's action, in the footer -->
<DateTimePicker label="Logged at" bind:value={loggedAt} granularity="second">
  {#snippet footer({ close })}
    <Button
      onclick={() => {
        loggedAt = now();
        close();
      }}>Now</Button
    >
  {/snippet}
</DateTimePicker>
```

## Decisions

- **One value, one string.** Two separate controls give two values that
  every form has to join and validate together; this control exists for
  the cases where the pair is one fact.
- **No implied time.** Picking a day with no time typed leaves the value
  `null`. Writing `00:00` would put a time the user never chose into the
  data.
- **The popup holds the calendar only.** The time is typed in the field,
  where the segments already are. A second set of time controls in the
  popup would give two places to edit one thing (see DTP1).
- **Focus moves to the time after a date-only pick**, so the control
  finishes the task instead of leaving a silent incomplete state.
- **`min` and `max` are date-times.** A date-only bound would leave the
  time of day ambiguous at both ends.
- **Flat props from both parts**, as in `DatePicker`: props first.
- **`step` keeps `TimeInput`'s default of 1.** There is no list of times
  here, so `TimePicker`'s 30 does not apply.

## Acceptance checklist

- [ ] Everything in the [`DateInput`](./date-input.md#acceptance-checklist)
      and [`TimeInput`](./time-input.md#acceptance-checklist) checklists
      holds for the respective group.
- [ ] The segments are one tab stop and the calendar button is the next;
      arrows cross between the groups; the last date segment advances into
      the first time segment.
- [ ] In a container too narrow for one line the time group wraps under
      the date; nothing scrolls sideways at a 320 CSS px viewport.
- [ ] `value` is `null` unless both groups are complete; `incomplete` is
      reported for a date without a time and the reverse.
- [ ] A pick with a complete time writes the value, fires change and
      commit, closes and returns focus to the field.
- [ ] A pick with an incomplete time fills the date, fires nothing, closes
      and focuses the first empty time segment.
- [ ] The calendar selects the date in the segments even while the time is
      empty.
- [ ] Bounds: days wholly outside are disabled in the calendar; boundary
      days are not; an out-of-bounds value is kept and reported.
- [ ] Pasting a date-time, a date alone and a time alone.
- [ ] Hidden input submits `YYYY-MM-DDTHH:mm` (or with seconds), an empty
      string when incomplete; reset restores the reset target.
- [ ] Segment order, the literal between the groups and the hour cycle
      follow the locale for `da`, `en-US`, `de` and `ja`.
- [ ] Compact viewport: sheet as `DatePicker`, with a Clear action when
      clearable; the hour segment takes focus after a date-only pick.
- [ ] Floating label is always floated; same height as `TextInput` at each
      size.
- [ ] Server-renders the closed field with the value and hydrates without
      warnings.

## Open questions

| #    | Question                                                                                         | Leaning                                                                                    |
| ---- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| DTP1 | Should the popup also offer the time (a list of times beside the calendar, as `TimePicker` has)? | No in 1.x. Revisit if touch users find typing the time after a pick awkward.               |
| DTP2 | Should there be a built-in "Now" action next to "Today"?                                         | No. It needs the clock and a rounding rule; the `footer` snippet covers it in three lines. |
