# DateRangePicker

Status: Built (2026-12-04) · Tier 1.0 · Phase 5 · v0: new

## Purpose

A start date and an end date in one field: two groups of typed segments in
one box, plus a button that opens a calendar to pick the range from.

It is built from the segments of [`DateInput`](./date-input.md), the range
mode of [`Calendar`](./calendar.md) and the popup behavior of
[`DatePicker`](./date-picker.md). This spec describes what is specific to a
range.

Use something else when:

| Need                                                    | Use                                                                  |
| ------------------------------------------------------- | -------------------------------------------------------------------- |
| One date                                                | [`DatePicker`](./date-picker.md)                                     |
| A range that is always visible                          | [`Calendar`](./calendar.md) with `mode="range"`                      |
| Start and end that are validated or laid out separately | Two `DatePicker`s                                                    |
| A whole week or month                                   | [`WeekPicker`](./week-picker.md), [`MonthPicker`](./month-picker.md) |

## Anatomy

The field parts of the
[field contract](../../conventions.md#8-the-field-contract), plus:

| Part         | `data-ui`                        | Element                    | Notes                                                                            |
| ------------ | -------------------------------- | -------------------------- | -------------------------------------------------------------------------------- |
| Root         | `date-range-picker`              | `<div>`                    | The field wrapper. Takes `class`.                                                |
| Control      | `date-range-picker.control`      | `<div>`                    | The box.                                                                         |
| Leading      | `date-range-picker.leading`      | wrapper                    | The `icon` or `leading` content.                                                 |
| Input        | `date-range-picker.input`        | `<div role="group">`       | Holds both dates. The target element.                                            |
| Start        | `date-range-picker.start`        | `<div role="group">`       | The start date's segments.                                                       |
| Separator    | `date-range-picker.separator`    | `<span>`                   | Between the two dates. Hidden from assistive technology.                         |
| End          | `date-range-picker.end`          | `<div role="group">`       | The end date's segments.                                                         |
| Segment      | `date-range-picker.segment`      | `<span role="spinbutton">` | As in `DateInput`.                                                               |
| Literal      | `date-range-picker.literal`      | `<span>`                   | The separators inside one date.                                                  |
| Trailing     | `date-range-picker.trailing`     | wrapper                    | The `trailing` content.                                                          |
| Clear        | `date-range-picker.clear`        | `<button>`                 | Only when clearable and anything is filled in.                                   |
| Button       | `date-range-picker.button`       | `<button>`                 | The calendar button. A tab stop.                                                 |
| Popup        | `date-range-picker.popup`        | `<div>`                    | Top layer. Anchored panel, or the content of a bottom sheet. Holds a `Calendar`. |
| Presets      | `date-range-picker.presets`      | `<div role="group">`       | Only with `presets`.                                                             |
| Preset       | `date-range-picker.preset`       | `<button>`                 | One per preset.                                                                  |
| Footer       | `date-range-picker.footer`       | `<div>`                    | Only with the `footer` snippet, or in the sheet when clearable.                  |
| Clear action | `date-range-picker.clear-action` | `<button>`                 | Sheet presentation only, when clearable and anything is set. In the footer.      |
| Form inputs  | —                                | two `<input hidden>`       | Only when `startName` or `endName` is given.                                     |

In the sheet presentation the chrome (backdrop, handle, heading, close
button) is the [`Sheet`](./sheet.md)'s, with the sheet's part names, as in
[`DatePicker`](./date-picker.md#anatomy).

## API

### Types

`IsoDate`, `IsoMonth` and `DateRange` come from the
[calendar engine](../engines/calendar.md).

```ts
interface DateRangePreset {
  label: string;
  /** A fixed range, or a function of today's date for relative ranges. */
  range: DateRange | ((today: IsoDate) => DateRange);
}

interface DateRangePickerDetail {
  /** Neither empty nor complete: one end is missing or half typed. */
  incomplete: boolean;
  /** An end is ruled out by `min`, `max` or `isDateDisabled`. */
  unavailable: boolean;
}

type DateRangePickerCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "select"
  | "swipe";
```

### Props

Rest props go to the input group (`date-range-picker.input`).

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`size`, `id`, `icon`, `leading`, `trailing`, `class`, `classes`, `ref`. No
`placeholder`. No `name`: see `startName` and `endName`.

**From `Calendar`**, passed to the calendar in the popup: `visibleMonth`
(bindable), `weekNumbers`, `fixedWeeks`, `firstDayOfWeek`, `today`.

**From the overlay contract**, with these defaults: `open` (bindable,
`false`), `placement` (`"bottom-start"`), `offset`, `flip`, `shift`,
`viewportPadding`, `matchAnchorWidth` (`false`), `presentation`
(`"auto"`), `closeOnEscape`, `closeOnOutsidePress`, `closeOnFocusOut`
(`true`), `closeOnSelect` (`true`), `keepMounted`.

**Its own:**

| Prop             | Type                         | Default                      | Notes                                                                                                  |
| ---------------- | ---------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------ |
| `value`          | `DateRange`                  | `{ start: null, end: null }` | Bindable. Written as a new object on every change. `null` and `undefined` are read as the empty range. |
| `defaultValue`   | `DateRange`                  | initial value                | Reset target.                                                                                          |
| `startName`      | `string`                     | —                            | Form name of the start date.                                                                           |
| `endName`        | `string`                     | —                            | Form name of the end date.                                                                             |
| `min`            | `IsoDate`                    | —                            | Applies to both ends.                                                                                  |
| `max`            | `IsoDate`                    | —                            |                                                                                                        |
| `isDateDisabled` | `(date: IsoDate) => boolean` | —                            | Applies to both ends.                                                                                  |
| `clearable`      | `boolean`                    | `!required`                  | Shows a clear button while anything is filled in.                                                      |
| `months`         | `1 \| 2`                     | `2`                          | Month panels in the popup. Always one in the sheet.                                                    |
| `presets`        | `readonly DateRangePreset[]` | —                            | Named ranges offered beside the calendar.                                                              |

### Snippets

| Snippet    | Argument                                | Notes                       |
| ---------- | --------------------------------------- | --------------------------- |
| `leading`  | —                                       | Field contract.             |
| `trailing` | —                                       | Field contract.             |
| `day`      | as [`Calendar`](./calendar.md#snippets) | Passed to the calendar.     |
| `footer`   | `{ close }`                             | Content under the calendar. |

### Callbacks

| Callback               | Arguments                                        | Notes                                                                                                                                                                                            |
| ---------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `onvaluechange`        | `(value, DateRangePickerDetail)`                 | Whenever either end changes, from typing or picking. The first pick in the calendar reports an open end.                                                                                         |
| `onvaluecommit`        | `(value, DateRangePickerDetail)`                 | When a range is completed in the calendar; when a preset is chosen; on `Enter` in the field; on clear; and when focus leaves the field and popup with a value that differs from the last commit. |
| `onopenchange`         | `(open, { reason: DateRangePickerCloseReason })` |                                                                                                                                                                                                  |
| `onvisiblemonthchange` | `(month, {})`                                    | From the calendar.                                                                                                                                                                               |

### Exported methods

| Method    | Notes                                                                 |
| --------- | --------------------------------------------------------------------- |
| `focus()` | Focuses the first empty segment, else the first segment of the start. |

## Behavior

### The field

- The two dates are edited exactly as in
  [`DateInput`](./date-input.md#segments): six segments, one tab stop.
  `ArrowRight` on the start's last segment moves to the end's first, and
  completing the start's last segment moves there by itself. `Backspace`
  on the end's empty first segment moves back into the start.
- Each end is `null` until its three segments are filled. One end can be
  set while the other is empty; that is an incomplete range, reported as
  `incomplete: true`.
- **Order.** While typing, the value holds what was typed, even if the end
  is before the start. When the value is committed with both ends
  complete, they are put in order, so a committed range always has `start`
  on or before `end`.
- **Pasting.** One date (ISO, or in the locale's order) replaces the date
  the focus is in. Two dates, separated by a dash or written as an ISO
  interval (`start/end`), replace both. An ISO date-time is read as its
  date. Anything else changes nothing
  ([formatting engine](../engines/formatting.md#parsing-pasted-text)).
- The clear button empties both dates.
- Bounds are treated per end as in
  [`DateInput`](./date-input.md#bounds): typed dates are kept and reported
  as `unavailable`.
- **Narrow containers.** When the box is too narrow for both dates on one
  line, the end date wraps onto a second line under the start, and the box
  grows taller. It never scrolls sideways inside the box, so both ends
  stay visible, including at a 320 CSS px viewport
  ([conventions §12](../../conventions.md#12-accessibility-baseline)). A
  wrapped box is taller than other controls of its size; that is accepted
  where there is no room for one line.

### The popup

Opening and closing are as in
[`DatePicker`](./date-picker.md#opening-and-closing): the calendar button
or `Alt+ArrowDown`, never focus alone.

- The popup holds a `Calendar` in `range` mode bound to the same value,
  with `months` panels. The range is chosen as described under
  [`Calendar`](./calendar.md#choosing): first pick, preview, second pick,
  reversed picks swapped.
- On open the view shows the start's month, else today's, and focus is on
  the active cell.
- The first pick writes `{ start, end: null }`, which also empties the
  end's segments in the field. The second pick completes the range, fires
  the commit, and with `closeOnSelect` closes the popup and returns focus
  to the field.
- Closing the popup after only the first pick leaves the open-ended range
  in place. Nothing is restored.
- A complete range typed in the field is shown in the open calendar.

### Presets

- `presets` are listed beside the calendar, on its leading side, as a
  column of buttons.
- Choosing one sets the value to its range (a function is called with
  today's date), fires the commit, and with `closeOnSelect` closes the
  popup.
- The preset whose range equals the current value is marked as current.
- Presets whose range falls outside `min` and `max` are disabled.
- The calendar engine's functions (`today`, `addDays`, `monthRange`,
  `weekRange`) are what a project builds preset ranges from.

### States

As [`DatePicker`](./date-picker.md#states).

### Floating label

Permanently floated, as in `DateInput`.

### Small screens and touch

On a compact viewport the popup is a bottom sheet:

- The field's `label` is the heading.
- One month panel, whatever `months` says.
- Presets become a horizontally scrolling row above the calendar.
- No hover preview; the range shows once the second day is tapped.
- The footer is fixed and offers a "Clear" action
  (`date-range-picker.clear-action`, named by
  `labels.dateRangePicker.clear`) when clearable and anything is set.
- Opening the sheet does not raise the on-screen keyboard.

## Keyboard

**In the field**: every key of [`DateInput`](./date-input.md#keyboard),
across both dates, plus:

| Key                       | Action                                                                                          |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| `ArrowLeft`, `ArrowRight` | Also cross between the start's last segment and the end's first.                                |
| `Alt+ArrowDown`           | Opens the popup and moves focus to the active day.                                              |
| `Enter`                   | Commits (putting the ends in order), then submits the owning form.                              |
| `Tab`, `Shift+Tab`        | The six segments are one tab stop and the calendar button is the next; then out of the control. |

**On the calendar button**

| Key              | Action                                                                  |
| ---------------- | ----------------------------------------------------------------------- |
| `Enter`, `Space` | Opens the popup and moves focus to the active day; closes it when open. |

**In the popup**: every key of [`Calendar`](./calendar.md#keyboard) in
`range` mode, plus:

| Key                | Action                                                                                                                                         |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `Enter`, `Space`   | On a day: first or second pick. On a preset: chooses it.                                                                                       |
| `Escape`           | Closes; the value stays as it is, an open end included.                                                                                        |
| `Alt+ArrowUp`      | The same as `Escape`.                                                                                                                          |
| `Tab`, `Shift+Tab` | Through the presets, the header controls, the grid and the footer. Past either end it leaves and closes the popup (popover) or cycles (sheet). |

## Accessibility

- The input is a group named by the field label. Inside it, the start and
  the end are groups named `labels.dateRangePicker.start` and `.end`, so a
  segment is announced as "Day, Start date, Stay".
- Segments, the calendar button and the popup are wired as in
  [`DateInput`](./date-input.md#accessibility) and
  [`DatePicker`](./date-picker.md#accessibility): the calendar button is a
  tab stop, and in the sheet presentation the sheet is the only dialog.
- The error is referenced from the group and from the first segment of the
  start date.
- The presets are a group named by config; the current one has
  `aria-current="true"`.
- Completing a range in the calendar is announced politely with both
  dates, by the calendar, through the
  [announcer](../engines/announcer.md).

## Forms

- `startName` and `endName` each render a hidden input carrying that end
  as `YYYY-MM-DD`; an empty or half-typed end submits an empty string.
  Either name can be given without the other.
- There is no single-field form of the value. Passing `name` is a
  development warning.
- `form` is the id of the form both inputs belong to, when the control
  does not stand inside it, as on
  [`DateInput`](./date-input.md#forms).
- What is submitted is the value as it stands; ends typed in reverse and
  not yet committed are put in order before submission.
- `disabled` removes both from the submission; `readonly` does not.
- A form reset returns it to `defaultValue`, or to the value at mount.

## Styling hooks

**Attributes**: `data-ui` on every part. On the root: `data-field`,
`data-size`, `data-filled` (a complete range), `data-incomplete`,
`data-unavailable`. On segments: `data-segment`, `data-placeholder`. On
the popup: `data-state`, `data-placement`, `data-presentation`.

**Recipe** (`recipes.dateRangePicker`): `base`; `sizes.sm` / `md` / `lg`;
and under `parts`: `control`, `leading`, `input`, `start`, `separator`,
`end`, `segment`, `literal`, `trailing`, `clear`, `button`, `popup`,
`presets`, `preset`, `footer`, `clearAction`.

Draws on the shared `field` and `control` recipes for the box, `popup` for
the popup, and `item` for the presets. In the sheet presentation the
surface and its chrome are styled by the shared `sheet` recipe. The
calendar inside is styled by `recipes.calendar`.

**Component tokens**: none.

## Configuration

- `defaults.DateRangePicker` — default props.
- Labels (`labels.dateRangePicker`): `start` ("Start date"), `end` ("End
  date"), `separator` ("–"), `open` ("Open calendar"), `clear` ("Clear",
  for the clear button in the box and the Clear action in the sheet),
  `presets` ("Presets"). Segment placeholders and names are
  `labels.dateInput`'s.
- Icons: `calendar`, `close`.

## Usage sketches

```svelte
<!-- The common case -->
<DateRangePicker label="Stay" bind:value={stay} startName="arrival" endName="departure" />

<!-- With presets -->
<DateRangePicker
  label="Period"
  bind:value={period}
  max={today()}
  presets={[
    { label: "Last 7 days", range: (day) => ({ start: addDays(day, -6), end: day }) },
    { label: "This month", range: (day) => monthRange(monthOf(day)) },
  ]}
/>
```

## Decisions

- **One value, one field.** `value` is a `DateRange` object, the library's
  range shape (conventions §4), not two props.
- **Two form names, not one.** A server wants two dates; an interval
  string would have to be parsed again on the other side
  ([field engine](../engines/field.md#form-participation)).
- **An open-ended range is a real value.** The first pick and a half-typed
  field both write `{ start, end: null }`. Hiding it until the range is
  complete would need a private copy of the value and would make the
  field and the binding disagree.
- **Typed ends are ordered on commit, not while typing.** Swapping
  segments under the caret is disorienting; leaving a committed range
  reversed means every consumer has to handle it. See DRP1.
- **Presets are data** (`presets`), not a snippet: they are the common
  customization, and the popup needs to know them to mark the current one
  and lay them out in the sheet.
- **`months` defaults to 2 here** and to 1 in `Calendar`: a range often
  crosses a month boundary.
- **No `todayButton`.** Today is one day, not a range; "Today" as a range
  is a preset.

Corrections made while building (D30):

- **One tab stop for six segments: the date the keyboard was in last has it.**
  The arrows and a completed last segment cross from the start into the end,
  and `Backspace` on the end's empty first segment goes back.
- **What is done to both dates is one change and one commit:** a second pick,
  a preset, a paste of two dates, clearing, and settling a range typed in
  reverse.
- **The range is put in order when it is settled** (on leaving, on `Enter`,
  with the second pick and with a preset). What is submitted is in order
  whether it is settled or not, and so is what the calendar shows.
- **A paste of two dates replaces both.** They may be parted by a dash, be an
  ISO interval (`2026-04-01/2026-04-09`), or be six numbers in the locale's
  order. One date is left to the date the focus is in. A copy of a complete
  range gives `start – end` as the field writes it.
- **`data-filled` is a complete range.** `focus()` goes to the end when the
  start is complete and the end is not.
- **The two dates are groups of their own,** `date-range-picker.start` and
  `date-range-picker.end`, each with an id and a name from
  `labels.dateRangePicker`. The error is described by the start's first
  segment only.
- **A preset that is a function is disabled until today is known:** after the
  component has mounted, or with `today`. One whose range lies outside `min`
  and `max` is disabled. The preset the value matches has
  `aria-current="true"`.
- **Presets are a column before the calendar, and a scrolling row over it in
  the sheet.**
- **The box may change height as it is left:** a range that wraps onto two
  lines can become one. It settles when the press that left it ends (`resizes`
  of `watchLeaving`), so a button that moved from under the pointer is still
  clicked.
- **The shell is `DatePicker`'s** in everything else: where focus returns,
  where the popup opens, the button, the sheet's footer and its Clear action
  ([its spec](./date-picker.md#decisions)).
- **`form` is a prop,** added on 2026-12-06 with
  [`DateInput`](./date-input.md#decisions)'s: outside its form's element
  the control was not in the form's data.

## Acceptance checklist

- [x] Renders label, box, description and error per the field contract;
      the `id` lands on the input group.
- [x] Six segments, one tab stop, and the calendar button as the next;
      movement and auto-advance cross from the start into the end and
      back.
- [x] In a container too narrow for one line the end date wraps under the
      start; nothing scrolls sideways at a 320 CSS px viewport.
- [x] `value` is always a `{ start, end }` object; `null` and `undefined`
      are accepted as empty.
- [x] One end set and the other empty is reported as `incomplete`.
- [x] Ends typed in reverse are swapped on commit and before submission.
- [x] Pasting one date, two dates, an ISO interval and an ISO date-time.
- [x] Calendar: first pick empties the end, preview on hover and keyboard,
      second pick commits and closes; reversed picks are swapped.
- [x] Closing after the first pick leaves the open-ended range.
- [x] Presets set the value, commit and close; relative presets use
      today's date; the current preset is marked; out-of-bounds presets
      are disabled.
- [x] `onvaluecommit` fires in each of the five listed situations and not
      for the first pick.
- [x] `startName` and `endName` submit `YYYY-MM-DD` or an empty string;
      `name` warns in development; reset restores the reset target.
- [x] `disabled` and `readonly` behave as in `DatePicker`.
- [ ] Compact viewport: a sheet with one month, presets as a row, a fixed
      footer with Clear when clearable, no keyboard raised; the sheet's
      chrome carries the `sheet.*` part names.
      All of it is tested but the keyboard itself, which no test browser has:
      focus goes into the sheet and to no text field. On a phone it has not
      been looked at.
- [x] Group and segment names are announced as described, checked with a
      screen reader.
      The names of the two groups and of their segments are tested. Heard on
      GitHub's runners on 2026-12-05, under VoiceOver with WebKit and NVDA
      with Chromium and with Firefox: "Stay, grouping, Arrival and departure.
      Start date Stay, grouping. Month, Start date Stay, spin button" from
      NVDA, and "March Month, Start date stepper Start date Period group" from
      VoiceOver.
- [x] Floating label is always floated.
- [x] Same height as `TextInput` at each size; light and dark; both
      densities.
- [x] Server-renders the closed field with both dates and hydrates
      without warnings.

## Open questions

| #    | Question                                                                                         | Leaning                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| DRP1 | Ends typed in reverse: swap on commit (proposed), or keep them and report it for validation?     | Swap. The intent is almost always clear, and a committed range is then always ordered.             |
| DRP2 | Should the library ship ready-made presets ("Last 7 days", "This month") with translated labels? | Not in 1.0. The engine functions make them one line each; ship them if every project repeats them. |
| DRP3 | Minimum and maximum length of a range (`minDays`, `maxDays`)?                                    | Later. It is validation today; add props when a booking screen needs the grid to enforce it.       |
