# WeekPicker

Status: Built (2026-12-04) · Tier 1.0 · Phase 5 · v0: the `WeekPicker` panel (now
`Calendar` in `week` mode) and forms `WeekPickerInput`, rebuilt as one core
field

## Purpose

A field for an ISO week of a year: a delivery week, a planning week, a
timesheet week. Typed entry of week number and year, plus a button that
opens a calendar whose rows are the weeks.

It is a [`DatePicker`](./date-picker.md) for a coarser unit. This spec
lists the differences; everything else is as written there and in
[`DateInput`](./date-input.md).

Use something else when:

| Need                                     | Use                                            |
| ---------------------------------------- | ---------------------------------------------- |
| A specific day                           | [`DatePicker`](./date-picker.md)               |
| Any seven days, or a range of any length | [`DateRangePicker`](./date-range-picker.md)    |
| A week list that is always visible       | [`Calendar`](./calendar.md) with `mode="week"` |

## Anatomy

`WeekPicker` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts (root,
`field.label`, `field.marker`, `field.description`, `field.error`) plus:

| Part         | `data-ui`                  | Element                    | Notes                                                                                                                   |
| ------------ | -------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Root         | `week-picker`              | `<div>`                    | The field wrapper. Takes `class`.                                                                                       |
| Control      | `week-picker.control`      | `<div>`                    | The box.                                                                                                                |
| Leading      | `week-picker.leading`      | wrapper                    | The `icon` or `leading` content.                                                                                        |
| Input        | `week-picker.input`        | `<div role="group">`       | Holds the two segments. The target element.                                                                             |
| Segment      | `week-picker.segment`      | `<span role="spinbutton">` | Two: `week` and `year` (`data-segment`). Editable, as in [`DateInput`](./date-input.md#segments-are-editable-elements). |
| Literal      | `week-picker.literal`      | `<span>`                   | The text of the pattern around the segments ("Week", the comma). Hidden from assistive technology.                      |
| Trailing     | `week-picker.trailing`     | wrapper                    | The `trailing` content.                                                                                                 |
| Clear        | `week-picker.clear`        | `<button>`                 | Only when clearable and a segment is filled. Not a tab stop.                                                            |
| Button       | `week-picker.button`       | `<button>`                 | The calendar button at the end of the box. Opens and closes the popup. A tab stop.                                      |
| Popup        | `week-picker.popup`        | `<div>`                    | Top layer. Anchored panel, or the content of a bottom sheet. Holds a `Calendar` in `week` mode.                         |
| Footer       | `week-picker.footer`       | `<div>`                    | Only with `todayButton`, the `footer` snippet, or in the sheet when clearable.                                          |
| Today        | `week-picker.today`        | `<button>`                 | Only with `todayButton`. The "This week" action.                                                                        |
| Clear action | `week-picker.clear-action` | `<button>`                 | Sheet presentation only, when clearable and a value is set.                                                             |
| Form input   | —                          | `<input hidden>`           | Only when `name` is given.                                                                                              |

The list of weeks inside the popup is a real [`Calendar`](./calendar.md)
and keeps its own `calendar.…` parts. In the sheet presentation the chrome
(backdrop, handle, heading, close button) is the [`Sheet`](./sheet.md)'s,
with the sheet's part names; this component has no parts for it
([presentation engine](../engines/presentation.md#what-changes-in-the-sheet-presentation)).

## API

### Types

`IsoWeek`, `IsoMonth` and `IsoDate` come from the
[calendar engine](../engines/calendar.md); `DateInputDetail` from
[`DateInput`](./date-input.md#types).

`WeekPickerCloseReason` is the same union as
[`DatePickerCloseReason`](./date-picker.md#types).

### Props

Rest props go to the input group (`week-picker.input`).

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `icon`, `leading`, `trailing`, `class`, `classes`,
`ref`. No `placeholder`.

**From the overlay contract**, with the same defaults as
[`DatePicker`](./date-picker.md#props).

**Its own:**

| Prop             | Type                         | Default                    | Notes                                                                                                                  |
| ---------------- | ---------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `value`          | `IsoWeek \| null`            | `null`                     | Bindable. `null` until both segments are filled.                                                                       |
| `defaultValue`   | `IsoWeek \| null`            | initial value              | Reset target.                                                                                                          |
| `min`            | `IsoWeek`                    | —                          | Inclusive.                                                                                                             |
| `max`            | `IsoWeek`                    | —                          | Inclusive.                                                                                                             |
| `isDateDisabled` | `(date: IsoDate) => boolean` | —                          | Asked about the Monday of a week; rules out the whole week ([calendar engine](../engines/calendar.md#disabled-dates)). |
| `clearable`      | `boolean`                    | `!required`                |                                                                                                                        |
| `visibleMonth`   | `IsoMonth`                   | from the value, else today | Bindable. The month the popup shows.                                                                                   |
| `fixedWeeks`     | `boolean`                    | `true`                     | Passed to the calendar.                                                                                                |
| `today`          | `IsoDate`                    | the current date           | Which day is marked as today.                                                                                          |
| `todayButton`    | `boolean`                    | `false`                    | Adds a "This week" action under the calendar.                                                                          |

There is no `firstDayOfWeek` and no `weekNumbers`: a week picker always
shows Monday-first rows with their ISO week numbers.

### Snippets

`leading`, `trailing`, `day` and `footer({ close })`, as in
[`DatePicker`](./date-picker.md#snippets).

### Callbacks

`onvaluechange`, `onvaluecommit`, `onopenchange` and
`onvisiblemonthchange`, as in
[`DatePicker`](./date-picker.md#callbacks), with `IsoWeek | null` as the
value.

### Exported methods

| Method    | Notes                                                    |
| --------- | -------------------------------------------------------- |
| `focus()` | Focuses the first empty segment, else the first segment. |

## Behavior

### Weeks

- A week is an ISO 8601 week: Monday to Sunday, numbered so that week 1
  holds the year's first Thursday
  ([calendar engine](../engines/calendar.md#conventions)). This is the
  same in every locale; a week picker's value is an ISO week, so the
  numbers it shows are ISO numbers.
- The year in the field is the week-numbering year, which differs from the
  calendar year for a few days around new year (1 January 2027 is in week
  53 of 2026).

### The field

Segmented entry as in [`DateInput`](./date-input.md#segments), with these
differences:

- Two segments, week and year, laid out by a pattern from config
  (`labels.weekPicker.pattern`, default `"Week {week}, {year}"`). The text
  around the two placeholders becomes the literals, and the order of the
  placeholders is the order of the segments, so a translation can change
  both.
- The week segment takes two digits, 1 to 53. It is complete after two
  digits, or after one digit from 6 to 9.
- **Weeks that do not exist.** While the year is unknown, 53 is accepted.
  Once both segments are filled and that year has 52 weeks, the week is
  lowered to 52, and the corrected week is announced.
- `ArrowUp` and `ArrowDown` wrap within the year's weeks. An empty segment
  starts from the current week or its year.
- Pasting accepts an ISO week (`2026-W10`), a week and year in the
  pattern's order, and a full ISO date or date-time, which gives the week
  containing it
  ([formatting engine](../engines/formatting.md#parsing-pasted-text)).
  Anything else changes nothing.
- Complete, incomplete and unavailable are as in
  [`DateInput`](./date-input.md#complete-and-incomplete), with weeks for
  dates.

The field shows the week number only. To show the dates it covers, put
them in the `description` (see the sketches).

### The popup

Opening, closing and the interplay of field and popup are as in
[`DatePicker`](./date-picker.md#behavior). What it holds is different:

- A [`Calendar`](./calendar.md) in `week` mode: one month, a week-number
  column, and whole rows that are chosen as one.
- On open the month containing the selected week's Thursday is shown,
  else the current month, and focus is on the selected week, else the
  current one.
- Hovering highlights the whole row. Pressing anywhere on it writes
  `value`, fires the commit, closes (with `closeOnSelect`) and returns
  focus to the field.
- A week that spans two months appears in both; it is the same week.
- Weeks outside `min` and `max` cannot be reached or chosen; a week ruled
  out by `isDateDisabled` can be focused but not chosen
  ([calendar engine](../engines/calendar.md#disabled-dates)).
- `todayButton` adds "This week".

### States, floating label, small screens

As [`DatePicker`](./date-picker.md#states). The label stays floated
permanently. In the sheet each week row is at least 44 px tall, and when
`clearable` and a value is set the footer offers a "Clear" action
(`week-picker.clear-action`, named by `labels.weekPicker.clear`).

## Keyboard

Each segment follows the ARIA spinbutton pattern; the popup follows the
date picker dialog pattern with the list keys of `Calendar`'s `week` mode.

**In the field** (focus on a segment)

| Key                       | Action                                                                                                                                                                                         |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Digits                    | Fill the segment; move to the next when it is complete. The week is complete after two digits or a first digit of 6 to 9; the year after four digits. Focus never leaves the control this way. |
| `ArrowUp`, `ArrowDown`    | Increase or decrease the segment by one. The week wraps within the year's weeks (52 or 53 to 1) without changing the year.                                                                     |
| `PageUp`, `PageDown`      | Larger steps: 4 weeks, 10 years.                                                                                                                                                               |
| `Home`, `End`             | The segment's lowest or highest value (week 1, or the year's last week).                                                                                                                       |
| `ArrowLeft`, `ArrowRight` | Previous or next segment. Stops at the ends.                                                                                                                                                   |
| Separator characters      | Next segment, when the current one has content.                                                                                                                                                |
| `Backspace`               | Removes the last digit; on an empty segment, moves to the previous one.                                                                                                                        |
| `Delete`                  | Empties the segment.                                                                                                                                                                           |
| Paste shortcut            | Replaces the whole week.                                                                                                                                                                       |
| `Alt+ArrowDown`           | Opens the popup and moves focus to the selected week, else the current one.                                                                                                                    |
| `Enter`                   | Commits the value, then submits the owning form.                                                                                                                                               |
| `Tab`, `Shift+Tab`        | The segments are one tab stop and the calendar button is the next; then out of the control.                                                                                                    |

**On the calendar button**

| Key              | Action                                                              |
| ---------------- | ------------------------------------------------------------------- |
| `Enter`, `Space` | Opens the popup and moves focus into the list; closes it when open. |

**In the popup** (focus on a week)

| Key                              | Action                                                                                                                                                                                               |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ArrowUp`, `ArrowDown`           | Previous or next week, moving the view across month boundaries.                                                                                                                                      |
| `Home`, `End`                    | First or last week of the month on display.                                                                                                                                                          |
| `PageUp`, `PageDown`             | The corresponding week in the previous or next month.                                                                                                                                                |
| `Shift+PageUp`, `Shift+PageDown` | The corresponding week in the previous or next year.                                                                                                                                                 |
| `Enter`, `Space`                 | Chooses the focused week and, with `closeOnSelect`, closes.                                                                                                                                          |
| `Escape`, `Alt+ArrowUp`          | Closes without changing the value; focus returns to the field.                                                                                                                                       |
| `Tab`, `Shift+Tab`               | Through previous month, the month and year selects, next month, the list and the footer. In the popover presentation, moving past either end leaves the popup and closes it; in the sheet it cycles. |

A move past `min` or `max` lands on the bound.

## Accessibility

- The input is a group named by the field label and described by the
  description and error. The error is also referenced from the first
  segment ([field engine](../engines/field.md#groups)).
- Each segment has `role="spinbutton"`, a name made of its own label and
  the field's ("Week, Delivery week"), `aria-valuemin`, `aria-valuemax`,
  `aria-valuenow` and `aria-valuetext`. The week segment's
  `aria-valuetext` includes the dates the week covers ("Week 10, 2 to 8
  March 2026") once the year is known; an empty segment has
  `labels.dateInput.empty`. `aria-required`, `aria-invalid` and
  `aria-readonly` are set on the segments.
- A week lowered from 53 to 52 because the year has no week 53 is
  announced politely (`labels.weekPicker.corrected`) through the
  [announcer](../engines/announcer.md).
- The clear button has a name from config and is not a tab stop; clearing
  by keyboard is `Backspace` and `Delete` in the segments, exposed through
  `aria-keyshortcuts`.
- The calendar button has a name from config, `aria-haspopup="dialog"`,
  `aria-expanded`, and `aria-controls` while open. It is a tab stop
  ([field engine](../engines/field.md#box-controls)). `Alt+ArrowDown` in
  the segments is a shortcut for it, exposed with `aria-keyshortcuts`.
- In the popover presentation the popup has `role="dialog"` and is named
  by the field label. In the sheet presentation the sheet is the dialog,
  modal and named by its heading, and the popup is a plain container.
- Inside it is the `week` mode list of
  [`Calendar`](./calendar.md#accessibility): a listbox of weeks, each an
  option named by its number and date span, with `aria-selected`.
- Deviations: the dialog is not modal in the popover presentation, like
  every other anchored popup; `Tab` does not step through the two
  segments (one tab stop, as in `DateInput`).

## Forms

- With a `name`, a hidden input carries the value as `YYYY-Www`
  (`2026-W10`); an empty or incomplete control submits an empty string.
- `disabled`, `readonly`, reset and `form` as in
  [`DateInput`](./date-input.md#forms).

## Styling hooks

**Attributes**: as [`DatePicker`](./date-picker.md#styling-hooks).
`data-segment` is `week` or `year`.

**Recipe** (`recipes.weekPicker`): `base`; `sizes.sm` / `md` / `lg`; and
under `parts`: `control`, `leading`, `input`, `segment`, `literal`,
`trailing`, `clear`, `button`, `popup`, `footer`, `today`, `clearAction`.

Draws on the shared `field`, `control` and `popup` recipes. In the sheet
presentation the surface and its chrome are styled by the shared `sheet`
recipe. The list of weeks is styled by `recipes.calendar`.

**Component tokens**: none.

## Configuration

- `defaults.WeekPicker` — default props.
- Labels (`labels.weekPicker`): `pattern` ("Week {week}, {year}"), the
  placeholder `week` ("ww"), the segment name `weekLabel` ("Week"), `open`
  ("Open week picker"), `today` ("This week"), `clear` ("Clear", for the
  clear button in the box and the Clear action in the sheet), `corrected`
  (`(week, year) => "Changed to week 52, 2026"`, announced when week 53 is
  lowered). The year segment's placeholder and name, and `empty`, are
  `labels.dateInput`'s. The names of weeks in the popup are
  `labels.calendar.weekOf`.
- Two labels describe a week, on purpose. `pattern` lays out an editable
  field, so it has to say where the two segments sit and what text stands
  between them. `labels.calendar.weekOf` names a week in running text and
  announcements, and is a function so a language can inflect it. A
  translation normally gives both the same words.
- Icons: `calendar`, `close`.

## Usage sketches

```svelte
<WeekPicker label="Delivery week" bind:value={week} name="week" min={weekOf(today())} />

<!-- Showing which dates the chosen week covers -->
<WeekPicker
  label="Timesheet"
  bind:value={week}
  description={week ? formatDateRange(weekRange(week).start, weekRange(week).end) : undefined}
  todayButton
/>
```

## Decisions

- **One field in core.** v0 split it into a panel in core and a wrapper in
  forms around a native `type="week"` input, which Firefox and Safari do
  not support.
- **ISO weeks, Monday first, in every locale.** Carried over from v0. The
  value format is the ISO week, and a row has to be exactly one value for
  choosing a row to make sense. So this picker ignores the locale's first
  day of the week and takes no `firstDayOfWeek`.
- **A pattern label lays out the field.** `Intl` has no format for week
  and year, and languages differ in word and order ("Uge 10, 2026"), so
  the layout is a translatable string.
- **`week` is a segment kind of its own** in the
  [formatting engine](../engines/formatting.md#segments), the only one
  whose position comes from a label pattern instead of the locale.
- **Week 53 is corrected, not flagged**, like 31 April in `DateInput`.
- **Bounds are weeks** (`min="2026-W10"`), as in v0 and in native week
  inputs. `isDateDisabled` keeps the shared date signature, asked about
  the Monday.
- **`todayButton` and `visibleMonth` are reused** from the other pickers
  with the same meaning.

Corrections made while building (D30):

- **The shell is `DatePicker`'s.** What is corrected in [its
  spec](./date-picker.md#decisions) holds here, with `labels.weekPicker` and
  the part names of this control.
- **Week 53 is judged once the year is known.** Until then the week stands; a
  year with 52 weeks lowers it, and the correction is announced.
- **A pasted week is read in the order of the field's pattern,** so a pattern
  with the year first reads the year first.
- **`form` is a prop,** added on 2026-12-06 with
  [`DateInput`](./date-input.md#decisions)'s: outside its form's element
  the control was not in the form's data.

## Acceptance checklist

- [x] Renders per the field contract; the `id` lands on the input group.
- [x] The field follows `labels.weekPicker.pattern`, including a pattern
      that puts the year first; the segments are one tab stop and the
      calendar button is the next.
- [x] Every row of the three key tables behaves as written.
- [x] `value` is `YYYY-Www` or `null`; change, commit, `incomplete` and
      `unavailable` behave as in `DateInput`.
- [x] Week 53 is accepted for 53-week years and lowered to 52 otherwise,
      with the correction announced.
- [x] The year is the week-numbering year: 1 January 2027 is `2026-W53`.
- [x] Pasting an ISO week, a week and year, a full date and a date-time.
- [x] The popup starts on Monday in a Sunday-first locale and shows ISO
      week numbers.
- [x] The popup shows the month of the selected week's Thursday, focuses
      the selected or current week, and every `week` mode key works.
- [x] A week shown in two months is selected in both.
- [x] Weeks outside `min` and `max` cannot be chosen.
- [x] A pick writes the value, commits, closes and returns focus.
- [x] Hidden input submits `YYYY-Www`, an empty string when empty; reset
      restores the reset target.
- [x] Opens only from the button (pointer, `Enter`, `Space`) and
      `Alt+ArrowDown`.
- [x] Compact viewport: a sheet with 44 px rows and a Clear action when
      clearable; the sheet is the only dialog.
- [ ] ARIA wiring matches the Accessibility section in both
      presentations, checked with a screen reader.
      The wiring is tested in both presentations. No screen reader has read
      it.
- [x] Works identically in Chromium, Firefox and WebKit.
- [x] Same height as `TextInput` at each size; light and dark; both
      densities.
- [x] Server-renders the closed field and hydrates without warnings.

## Open questions

| #   | Question                                                                       | Leaning                                                                              |
| --- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| WP1 | Should the field show the week's date span inside the box, after the segments? | No. It doubles the width; `description` is the place for it, as in the sketch.       |
| WP2 | Support non-ISO week numbering (US weeks starting on Sunday)?                  | No. The value format is the ISO week; another numbering would be another value type. |
