# MonthPicker

Status: Built (2026-12-04) · Tier 1.0 · Phase 5 · v0: the `MonthPicker` panel (now
`Calendar` in `month` mode) and forms `MonthPickerInput`, rebuilt as one
core field

## Purpose

A field for a month of a year: a billing period, an expiry month, a
reporting month. Typed entry in two segments, plus a button that opens a
grid of the twelve months.

It is a [`DatePicker`](./date-picker.md) for a coarser unit. This spec
lists the differences; everything else is as written there and in
[`DateInput`](./date-input.md).

Use something else when:

| Need                                | Use                                             |
| ----------------------------------- | ----------------------------------------------- |
| A specific day                      | [`DatePicker`](./date-picker.md)                |
| A month grid that is always visible | [`Calendar`](./calendar.md) with `mode="month"` |
| A month with no year (a birthday)   | `Select` with the month names                   |
| A year only                         | `YearPicker` (later), or `NumberInput`          |

## Anatomy

`MonthPicker` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts (root,
`field.label`, `field.marker`, `field.description`, `field.error`) plus:

| Part         | `data-ui`                   | Element                    | Notes                                                                                                                    |
| ------------ | --------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Root         | `month-picker`              | `<div>`                    | The field wrapper. Takes `class`.                                                                                        |
| Control      | `month-picker.control`      | `<div>`                    | The box.                                                                                                                 |
| Leading      | `month-picker.leading`      | wrapper                    | The `icon` or `leading` content.                                                                                         |
| Input        | `month-picker.input`        | `<div role="group">`       | Holds the two segments. The target element.                                                                              |
| Segment      | `month-picker.segment`      | `<span role="spinbutton">` | Two: `month` and `year` (`data-segment`). Editable, as in [`DateInput`](./date-input.md#segments-are-editable-elements). |
| Literal      | `month-picker.literal`      | `<span>`                   | The separator between the segments. Hidden from assistive technology.                                                    |
| Trailing     | `month-picker.trailing`     | wrapper                    | The `trailing` content.                                                                                                  |
| Clear        | `month-picker.clear`        | `<button>`                 | Only when clearable and a segment is filled. Not a tab stop.                                                             |
| Button       | `month-picker.button`       | `<button>`                 | The calendar button at the end of the box. Opens and closes the popup. A tab stop.                                       |
| Popup        | `month-picker.popup`        | `<div>`                    | Top layer. Anchored panel, or the content of a bottom sheet. Holds a `Calendar` in `month` mode.                         |
| Footer       | `month-picker.footer`       | `<div>`                    | Only with `todayButton`, the `footer` snippet, or in the sheet when clearable.                                           |
| Today        | `month-picker.today`        | `<button>`                 | Only with `todayButton`. The "This month" action.                                                                        |
| Clear action | `month-picker.clear-action` | `<button>`                 | Sheet presentation only, when clearable and a value is set.                                                              |
| Form input   | —                           | `<input hidden>`           | Only when `name` is given.                                                                                               |

The grid inside the popup is a real [`Calendar`](./calendar.md) and keeps
its own `calendar.…` parts. In the sheet presentation the chrome (backdrop,
handle, heading, close button) is the [`Sheet`](./sheet.md)'s, with the
sheet's part names; this component has no parts for it
([presentation engine](../engines/presentation.md#what-changes-in-the-sheet-presentation)).

## API

### Types

`IsoMonth` and `IsoDate` come from the
[calendar engine](../engines/calendar.md); `DateInputDetail` from
[`DateInput`](./date-input.md#types).

`MonthPickerCloseReason` is the same union as
[`DatePickerCloseReason`](./date-picker.md#types).

### Props

Rest props go to the input group (`month-picker.input`).

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `icon`, `leading`, `trailing`, `class`, `classes`,
`ref`. No `placeholder`.

**From the overlay contract**, with the same defaults as
[`DatePicker`](./date-picker.md#props).

**Its own:**

| Prop             | Type                         | Default                    | Notes                                                                                                                       |
| ---------------- | ---------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `value`          | `IsoMonth \| null`           | `null`                     | Bindable. `null` until both segments are filled.                                                                            |
| `defaultValue`   | `IsoMonth \| null`           | initial value              | Reset target.                                                                                                               |
| `min`            | `IsoMonth`                   | —                          | Inclusive.                                                                                                                  |
| `max`            | `IsoMonth`                   | —                          | Inclusive.                                                                                                                  |
| `isDateDisabled` | `(date: IsoDate) => boolean` | —                          | Asked about the first day of a month; rules out the whole month ([calendar engine](../engines/calendar.md#disabled-dates)). |
| `clearable`      | `boolean`                    | `!required`                |                                                                                                                             |
| `visibleMonth`   | `IsoMonth`                   | from the value, else today | Bindable. Its year is the year the popup shows.                                                                             |
| `today`          | `IsoDate`                    | the current date           | Which month is marked as current.                                                                                           |
| `todayButton`    | `boolean`                    | `false`                    | Adds a "This month" action under the grid.                                                                                  |

### Snippets

`leading`, `trailing` and `footer({ close })`, as in
[`DatePicker`](./date-picker.md#snippets). There is no `day` snippet.

### Callbacks

`onvaluechange`, `onvaluecommit`, `onopenchange` and
`onvisiblemonthchange`, as in
[`DatePicker`](./date-picker.md#callbacks), with `IsoMonth | null` as the
value.

### Exported methods

| Method    | Notes                                                    |
| --------- | -------------------------------------------------------- |
| `focus()` | Focuses the first empty segment, else the first segment. |

## Behavior

### The field

Segmented entry as in [`DateInput`](./date-input.md#segments), with these
differences:

- Two segments, month and year, in the order the locale writes a date's
  month and year, with its separator: `mm/yyyy`, `yyyy-mm`.
- The month is numeric, as everywhere in segmented entry. Its
  `aria-valuetext` is the month's name.
- There is no impossible combination to correct: every month exists in
  every year.
- Pasting accepts an ISO month (`2026-03`), a month and year in the
  locale's order, and a full ISO date or date-time, of which the month is
  taken ([formatting engine](../engines/formatting.md#parsing-pasted-text)).
  Anything else changes nothing.
- Complete, incomplete and unavailable are as in
  [`DateInput`](./date-input.md#complete-and-incomplete), with months for
  dates.

### The popup

Opening, closing and the interplay of field and popup are as in
[`DatePicker`](./date-picker.md#behavior). What it holds is different:

- A [`Calendar`](./calendar.md) in `month` mode: one year, twelve month
  cells in rows of three, with previous-year and next-year buttons and a
  year select.
- On open the year of the value is shown, else the current year, and
  focus is on the selected month, else the current month.
- Choosing a month writes `value`, fires the commit, closes (with
  `closeOnSelect`) and returns focus to the field.
- Months outside `min` and `max` cannot be reached or chosen; a month
  ruled out by `isDateDisabled` can be focused but not chosen
  ([calendar engine](../engines/calendar.md#disabled-dates)).
- `todayButton` adds "This month".

### States, floating label, small screens

As [`DatePicker`](./date-picker.md#states). The label stays floated
permanently. In the sheet the month cells fill the width and are at least
44 px tall, and when `clearable` and a value is set the footer offers a
"Clear" action (`month-picker.clear-action`, named by
`labels.monthPicker.clear`).

## Keyboard

Each segment follows the ARIA spinbutton pattern; the popup follows the
date picker dialog pattern with the grid keys of `Calendar`'s `month` mode.

**In the field** (focus on a segment)

| Key                       | Action                                                                                                                                                                                          |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Digits                    | Fill the segment; move to the next when it is complete. The month is complete after two digits or a first digit of 2 to 9; the year after four digits. Focus never leaves the control this way. |
| `ArrowUp`, `ArrowDown`    | Increase or decrease the segment by one. The month wraps (12 to 1) without changing the year.                                                                                                   |
| `PageUp`, `PageDown`      | Larger steps: 3 months, 10 years.                                                                                                                                                               |
| `Home`, `End`             | The segment's lowest or highest value.                                                                                                                                                          |
| `ArrowLeft`, `ArrowRight` | Previous or next segment. Stops at the ends.                                                                                                                                                    |
| Separator characters      | Next segment, when the current one has content.                                                                                                                                                 |
| `Backspace`               | Removes the last digit; on an empty segment, moves to the previous one.                                                                                                                         |
| `Delete`                  | Empties the segment.                                                                                                                                                                            |
| Paste shortcut            | Replaces the whole month.                                                                                                                                                                       |
| `Alt+ArrowDown`           | Opens the popup and moves focus to the selected month, else the current one.                                                                                                                    |
| `Enter`                   | Commits the value, then submits the owning form.                                                                                                                                                |
| `Tab`, `Shift+Tab`        | The segments are one tab stop and the calendar button is the next; then out of the control.                                                                                                     |

**On the calendar button**

| Key              | Action                                                              |
| ---------------- | ------------------------------------------------------------------- |
| `Enter`, `Space` | Opens the popup and moves focus into the grid; closes it when open. |

**In the popup** (focus on a month)

| Key                       | Action                                                                                                                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ArrowLeft`, `ArrowRight` | Previous or next month, crossing into the neighbouring year at the ends.                                                                                                                |
| `ArrowUp`, `ArrowDown`    | Three months back or forward (one row).                                                                                                                                                 |
| `Home`, `End`             | January or December of the year on display.                                                                                                                                             |
| `PageUp`, `PageDown`      | The same month in the previous or next year.                                                                                                                                            |
| `Enter`, `Space`          | Chooses the focused month and, with `closeOnSelect`, closes.                                                                                                                            |
| `Escape`, `Alt+ArrowUp`   | Closes without changing the value; focus returns to the field.                                                                                                                          |
| `Tab`, `Shift+Tab`        | Through previous year, the year select, next year, the grid and the footer. In the popover presentation, moving past either end leaves the popup and closes it; in the sheet it cycles. |

A move past `min` or `max` lands on the bound.

## Accessibility

- The input is a group named by the field label and described by the
  description and error. The error is also referenced from the first
  segment ([field engine](../engines/field.md#groups)).
- Each segment has `role="spinbutton"`, a name made of its own label and
  the field's ("Month, Billing period"), `aria-valuemin`, `aria-valuemax`,
  `aria-valuenow` and `aria-valuetext`: the month's name for the month
  segment, `labels.dateInput.empty` for an empty one. `aria-required`,
  `aria-invalid` and `aria-readonly` are set on the segments.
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
- Inside it is the `month` mode grid of
  [`Calendar`](./calendar.md#accessibility): rows of grid cells, each cell
  named by month and year, with `aria-selected`.
- Deviations: the dialog is not modal in the popover presentation, like
  every other anchored popup; `Tab` does not step through the two
  segments (one tab stop, as in `DateInput`).

## Forms

- With a `name`, a hidden input carries the value as `YYYY-MM`; an empty
  or incomplete control submits an empty string.
- `disabled`, `readonly`, reset and `form` as in
  [`DateInput`](./date-input.md#forms).

## Styling hooks

**Attributes**: as [`DatePicker`](./date-picker.md#styling-hooks).
`data-segment` is `month` or `year`.

**Recipe** (`recipes.monthPicker`): `base`; `sizes.sm` / `md` / `lg`; and
under `parts`: `control`, `leading`, `input`, `segment`, `literal`,
`trailing`, `clear`, `button`, `popup`, `footer`, `today`, `clearAction`.

Draws on the shared `field`, `control` and `popup` recipes. In the sheet
presentation the surface and its chrome are styled by the shared `sheet`
recipe. The grid is styled by `recipes.calendar`.

**Component tokens**: none.

## Configuration

- `defaults.MonthPicker` — default props.
- Labels (`labels.monthPicker`): `open` ("Open month picker"), `today`
  ("This month"), `clear` ("Clear", for the clear button in the box and
  the Clear action in the sheet). Segment placeholders and names are
  `labels.dateInput`'s (`month`, `year`, `monthLabel`, `yearLabel`,
  `empty`).
- Icons: `calendar`, `close`.

## Usage sketches

```svelte
<MonthPicker label="Billing period" bind:value={period} name="period" max={monthOf(today())} />

<MonthPicker label="Card expires" bind:value={expires} min={monthOf(today())} todayButton />
```

## Decisions

- **One field in core.** v0 split it into a panel in core and a wrapper in
  forms around a native `type="month"` input, which Firefox does not
  support at all; that gap was the reason the picker existed.
- **Typed entry is two numeric segments.** It matches `DateInput`, and it
  means a month can be entered without opening anything.
- **Bounds are months** (`min="2026-03"`), as in v0 and in native month
  inputs.
- **`isDateDisabled` keeps the date signature** shared by every date
  control, asked about the first of the month.
- **`todayButton` is reused** for "This month": same prop, same idea (jump
  to the current period), with its own label.
- **`visibleMonth` is reused** for the year on display, so the four
  pickers and `Calendar` share one name for the view.

Corrections made while building (D30):

- **The shell is `DatePicker`'s.** What is corrected in [its
  spec](./date-picker.md#decisions) holds here, with `labels.monthPicker` and
  the part names of this control: where focus returns, where the popup opens,
  a pick that settles at once, the button, the sheet's footer and its Clear
  action.
- **The field's segments are numeric, in the locale's order of month and
  year.** `{month}/{year}` in American English, `{year}-{month}` in Swedish.
- **The popup opens on the year of the value, else on this year,** and the
  Today action picks this month.
- **`form` is a prop,** added on 2026-12-06 with
  [`DateInput`](./date-input.md#decisions)'s: outside its form's element
  the control was not in the form's data.

## Acceptance checklist

- [x] Renders per the field contract; the `id` lands on the input group.
- [x] Segment order follows the locale; the segments are one tab stop and
      the calendar button is the next.
- [x] Every row of the three key tables behaves as written.
- [x] `value` is `YYYY-MM` or `null`; change, commit, `incomplete` and
      `unavailable` behave as in `DateInput`.
- [x] Pasting an ISO month, a localized month and year, a full date and a
      date-time.
- [x] The popup shows the value's year, focuses the selected or current
      month, and every `month` mode key works.
- [x] Months outside `min` and `max` cannot be chosen; previous and next
      year stop at the bounds.
- [x] A pick writes the value, commits, closes and returns focus.
- [x] `todayButton` picks the current month.
- [x] Hidden input submits `YYYY-MM`, an empty string when empty; reset
      restores the reset target.
- [x] Opens only from the button (pointer, `Enter`, `Space`) and
      `Alt+ArrowDown`.
- [x] Compact viewport: a sheet with 44 px cells and a Clear action when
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

| #   | Question                                                   | Leaning                                                                  |
| --- | ---------------------------------------------------------- | ------------------------------------------------------------------------ |
| MP1 | Should the month segment accept typed month names ("mar")? | No. It cannot be made predictable across locales; the popup shows names. |
