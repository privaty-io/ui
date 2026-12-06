# Calendar

Status: Built (2026-12-04) · Tier 1.0 · Phase 5 · v0: the `DatePicker`, `WeekPicker`
and `MonthPicker` panels, merged into one component

## Purpose

An always-visible calendar for choosing a day, a range of days, an ISO week
or a month. It is a form control in its own right, and it is the grid inside
the popup of every date picker.

Use something else when:

| Need                                            | Use                                                                  |
| ----------------------------------------------- | -------------------------------------------------------------------- |
| A date field in a form, with the grid on demand | [`DatePicker`](./date-picker.md)                                     |
| A range field                                   | [`DateRangePicker`](./date-range-picker.md)                          |
| A month or week field                           | [`MonthPicker`](./month-picker.md), [`WeekPicker`](./week-picker.md) |
| Typed entry with no grid                        | [`DateInput`](./date-input.md)                                       |
| Showing events or a schedule                    | Not this. `Calendar` chooses dates; it is not an agenda view.        |

## Anatomy

`Calendar` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts (root,
`field.label`, `field.marker`, `field.description`, `field.error`) plus:

| Part         | `data-ui`               | Element              | Notes                                                                                                                                              |
| ------------ | ----------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Root         | `calendar`              | `<div>`              | The field wrapper. Takes `class`.                                                                                                                  |
| Control      | `calendar.control`      | `<div role="group">` | The panel: header and grids. The target element.                                                                                                   |
| Header       | `calendar.header`       | `<div>`              | Navigation row.                                                                                                                                    |
| Previous     | `calendar.previous`     | `<button>`           | Previous month; previous year in `month` mode.                                                                                                     |
| Next         | `calendar.next`         | `<button>`           | The opposite.                                                                                                                                      |
| Month select | `calendar.month-select` | a `Select`           | Jumps to a month. Absent in `month` mode.                                                                                                          |
| Year select  | `calendar.year-select`  | a `Select`           | Jumps to a year.                                                                                                                                   |
| Months       | `calendar.months`       | `<div>`              | Holds one or two month panels.                                                                                                                     |
| Month        | `calendar.month`        | `<div>`              | One month panel.                                                                                                                                   |
| Title        | `calendar.title`        | `<div>`              | The month's name and year as text. Shown for the second month; visually hidden for the first, where the selects say it.                            |
| Grid         | `calendar.grid`         | `<div>`              | The grid of things to choose; a list of weeks in `week` mode.                                                                                      |
| Weekdays     | `calendar.weekdays`     | `<div>`              | The header row. Absent in `month` mode.                                                                                                            |
| Weekday      | `calendar.weekday`      | `<div>`              | One weekday name: a column header. The week-number column has one too.                                                                             |
| Week         | `calendar.week`         | `<div>`              | One row of days. The thing chosen in `week` mode.                                                                                                  |
| Row          | `calendar.row`          | `<div>`              | `month` mode only: one row of three months.                                                                                                        |
| Week number  | `calendar.week-number`  | `<div>`              | Only with `weekNumbers`. The row's header.                                                                                                         |
| Cell         | `calendar.cell`         | `<div>`              | A day; a month in `month` mode. It takes focus itself; there is no button inside it. In `week` mode days are plain text.                           |
| Ruler        | `calendar.ruler`        | `<div>`              | Nothing to style: an empty line as wide as the field, hidden from assistive technology, that tells the calendar how much room there is for months. |
| Form input   | —                       | `<input hidden>`     | Only when `name` (or `startName` / `endName`) is given.                                                                                            |

The roles these parts carry in each mode are under
[Accessibility](#accessibility).

## API

### Types

`IsoDate`, `IsoWeek`, `IsoMonth`, `DateRange` and `CalendarDay` come from
the [calendar engine](../engines/calendar.md).

```ts
type CalendarMode = "date" | "range" | "week" | "month";

interface CalendarValues {
  date: IsoDate | null;
  range: DateRange;
  week: IsoWeek | null;
  month: IsoMonth | null;
}

/** Bounds are written in the same format as the value. */
interface CalendarBounds {
  date: IsoDate;
  range: IsoDate;
  week: IsoWeek;
  month: IsoMonth;
}
```

`Calendar` is generic over its mode `M`: `value` is `CalendarValues[M]`,
`min` and `max` are `CalendarBounds[M]`.

### Props

Rest props go to the control (`calendar.control`).

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `class`, `classes`, `ref`. `Calendar` has no box, so
`labelPlacement="floating"` renders as `top`, and it takes no
`placeholder`, `icon`, `leading` or `trailing`.

**Its own:**

| Prop             | Type                         | Default                           | Notes                                                                                                                                                                                                                     |
| ---------------- | ---------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mode`           | `CalendarMode`               | `"date"`                          | What is being chosen. Fixed for the lifetime of the instance.                                                                                                                                                             |
| `value`          | `CalendarValues[M]`          | empty                             | Bindable. Empty is `null`; in `range` mode `{ start: null, end: null }`.                                                                                                                                                  |
| `defaultValue`   | `CalendarValues[M]`          | initial value                     | Reset target.                                                                                                                                                                                                             |
| `visibleMonth`   | `IsoMonth`                   | month of the value, else of today | Bindable. The month on display; with two months, the first. In `month` mode its year is the year on display.                                                                                                              |
| `months`         | `1 \| 2`                     | `1`                               | Month panels side by side. Ignored in `month` mode.                                                                                                                                                                       |
| `min`            | `CalendarBounds[M]`          | —                                 | Inclusive lower bound. Calendar engine.                                                                                                                                                                                   |
| `max`            | `CalendarBounds[M]`          | —                                 | Inclusive upper bound.                                                                                                                                                                                                    |
| `isDateDisabled` | `(date: IsoDate) => boolean` | —                                 | Rules out further days. In `week` mode it is asked about the week's Monday and in `month` mode about the first day of the month, and rules out the whole unit ([calendar engine](../engines/calendar.md#disabled-dates)). |
| `weekNumbers`    | `boolean`                    | `false`; `true` in `week` mode    | Adds the ISO week-number column.                                                                                                                                                                                          |
| `fixedWeeks`     | `boolean`                    | `true`                            | Always six rows, so the height does not change between months.                                                                                                                                                            |
| `firstDayOfWeek` | `number`                     | from the locale                   | ISO weekday the rows start on. Ignored in `week` mode, which always starts on Monday.                                                                                                                                     |
| `today`          | `IsoDate`                    | the current date                  | Which day is marked as today. For tests and for server rendering.                                                                                                                                                         |
| `startName`      | `string`                     | —                                 | `range` mode: form name of the start date.                                                                                                                                                                                |
| `endName`        | `string`                     | —                                 | `range` mode: form name of the end date.                                                                                                                                                                                  |

### Snippets

| Snippet | Argument                                                   | Replaces                                                                                                                                                                                                                                                            |
| ------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `day`   | `{ day, selected, active, inRange, rangeStart, rangeEnd }` | The content of one day cell (`day` is a `CalendarDay`). The cell, its role and its states stay. The cell's full date stays its name, and what the snippet renders is read after it: a number that only repeats the date is `aria-hidden`. Not used in `month` mode. |

### Callbacks

| Callback               | Arguments     | Notes                                                                                                |
| ---------------------- | ------------- | ---------------------------------------------------------------------------------------------------- |
| `onvaluechange`        | `(value, {})` | Every pick. In `range` mode also for the first pick, with `end: null`.                               |
| `onvaluecommit`        | `(value, {})` | With the change in `date`, `week` and `month` mode. In `range` mode only when the range is complete. |
| `onvisiblemonthchange` | `(month, {})` | The user navigated to another month.                                                                 |

### Exported methods

| Method    | Notes                                |
| --------- | ------------------------------------ |
| `focus()` | Focuses the active cell of the grid. |

## Behavior

### The view

- Shows `visibleMonth`. With `months={2}` it shows that month and the next,
  and navigation moves both by one month.
- Without a bound `visibleMonth`, the view starts on the month of the
  value (a range's start), else of today, clamped into `min` and `max`.
- When `value` is changed from outside, the view moves to show it.
- Previous and next step one month (one year in `month` mode). When the
  step would leave `min` or `max`, the button is dimmed, marked
  `aria-disabled` and does nothing, but it stays focusable. A natively
  disabled button would drop focus the moment the bound is reached, and
  inside a picker's popup that would count as focus leaving and close
  it.
- The month and year selects jump directly. Months outside the bounds are
  disabled options. Years run from the year of `min` to the year of `max`;
  without a bound, a hundred years either side of the year on display.
- Days of the neighbouring months fill the first and last rows. They are
  shown dimmed and can be chosen; choosing one moves the view to its
  month. With two months, a day is selectable only in the panel of its own
  month, so it never appears selected twice.
- Today is marked. Unless `today` is passed, the mark is applied after
  hydration, so server and client markup match in every time zone.

### The active cell

One cell is _active_: it is the grid's single tab stop and where the arrow
keys start from.

- It is the selected date (a range's start), else today, clamped into
  `min` and `max`.
- Keyboard navigation moves it, and the view follows it across month
  boundaries. Focus is never lost while the view changes, however fast the
  keys arrive.
- Moving the active cell does not select.

### Choosing

| Mode    | A pick                                                               |
| ------- | -------------------------------------------------------------------- |
| `date`  | Sets the value to that day. Picking the selected day again keeps it. |
| `week`  | Pressing anywhere on a row sets the value to that ISO week.          |
| `month` | Sets the value to that month.                                        |
| `range` | See below.                                                           |

Range mode:

1. With no range, or a complete one, a pick starts a new range: the value
   becomes `{ start: day, end: null }`.
2. While the end is open, the days between the start and the cell under
   the pointer or the keyboard are previewed.
3. The next pick completes the range. If it is before the start, the two
   are swapped, so the value always has `start` on or before `end`.
   Picking the start again gives a one-day range.
4. A value with only an `end` (typed into a `DateRangePicker`) is an open
   range like one with only a `start`: the next pick completes it, with
   the same swap rule.
5. Only the two ends must be selectable. Disabled days in between do not
   prevent a range (see CAL2).

### Disabled dates

Per the [calendar engine](../engines/calendar.md#disabled-dates):

- Days outside `min` and `max` are shown dimmed, cannot be chosen and
  cannot be reached with the keyboard: navigation stops on the bound.
- Days ruled out by `isDateDisabled` are shown dimmed and cannot be
  chosen, but can be reached, so a keyboard or screen-reader user can find
  out that they exist and are unavailable.
- A value that is already set on a ruled-out day is shown as selected.
- A malformed `min` or `max` is ignored, with a development warning.

### States

- `disabled`: dimmed; nothing is focusable; not submitted.
- `readonly`: the view can be navigated and cells can be focused; picks do
  nothing; submitted.
- `invalid`: the panel takes the invalid border; the error is linked.

### Small screens and touch

- Cells are at least 44 by 44 px on coarse pointers.
- `months={2}` shows one month when the container is too narrow for two
  (decided from the container's width, not the viewport's).
- In a container narrower than seven (or, with week numbers, eight) full
  cells, the cells share the width and become narrower; they keep their
  height and never go below the 24 px minimum. The grid never scrolls
  sideways, including at a 320 CSS px viewport
  ([conventions §12](../../conventions.md#12-accessibility-baseline)).
- There is no hover on touch, so the range preview appears only between
  the start and the keyboard-focused cell.

## Keyboard

Follows the ARIA Authoring Practices grid used in its date picker
examples.

**Header**

`Tab` moves through previous, month select, year select and next, then
into the grid. Each behaves as the control it is.

**Grid, `date` and `range` mode**

| Key                              | Action                                     |
| -------------------------------- | ------------------------------------------ |
| `ArrowLeft`, `ArrowRight`        | Previous or next day.                      |
| `ArrowUp`, `ArrowDown`           | Same weekday in the previous or next week. |
| `Home`, `End`                    | First or last day of the row.              |
| `PageUp`, `PageDown`             | Same day in the previous or next month.    |
| `Shift+PageUp`, `Shift+PageDown` | Same day in the previous or next year.     |
| `Enter`, `Space`                 | Chooses the active day.                    |
| `Tab`, `Shift+Tab`               | Leaves the grid.                           |

A move that lands on a day that does not exist (31 February) lands on the
last day of that month. A move past `min` or `max` lands on the bound.

**Grid, `week` mode**

| Key                              | Action                                      |
| -------------------------------- | ------------------------------------------- |
| `ArrowUp`, `ArrowDown`           | Previous or next week.                      |
| `Home`, `End`                    | First or last week of the month on display. |
| `PageUp`, `PageDown`             | Previous or next month.                     |
| `Shift+PageUp`, `Shift+PageDown` | Previous or next year.                      |
| `Enter`, `Space`                 | Chooses the active week.                    |

**Grid, `month` mode**

| Key                       | Action                                      |
| ------------------------- | ------------------------------------------- |
| `ArrowLeft`, `ArrowRight` | Previous or next month.                     |
| `ArrowUp`, `ArrowDown`    | Three months back or forward (one row).     |
| `Home`, `End`             | January or December of the year on display. |
| `PageUp`, `PageDown`      | Same month in the previous or next year.    |
| `Enter`, `Space`          | Chooses the active month.                   |

## Accessibility

- The control is a group named by the field label and described by the
  description and error. The error is also referenced from each grid (the
  week list in `week` mode), so it is read when focus enters the grid and
  not only on the group
  ([field engine](../engines/field.md#groups)).
- **`date` and `range` mode**, the structure of each month:

  | Part                   | Role           | Notes                                                                                                                                                                                |
  | ---------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | `calendar.grid`        | `grid`         | Named by its month and year.                                                                                                                                                         |
  | `calendar.weekdays`    | `row`          |                                                                                                                                                                                      |
  | `calendar.weekday`     | `columnheader` | Its accessible name is the full weekday name.                                                                                                                                        |
  | `calendar.week`        | `row`          |                                                                                                                                                                                      |
  | `calendar.week-number` | `rowheader`    | Named by `labels.calendar.weekOf`.                                                                                                                                                   |
  | `calendar.cell`        | `gridcell`     | Focusable itself (the roving tab stop), not a button inside a cell. Named by its full date ("Saturday 7 March 2026"), which is visually hidden text in the cell and no `aria-label`. |

  A cell has `aria-selected="true"` when it is the selected day, and
  `aria-selected="false"` otherwise. Today has `aria-current="date"`. A day
  ruled out by `isDateDisabled` has `aria-disabled="true"`.

- **Range**: the grid has `aria-multiselectable="true"`. The start, the
  end and every day between them have `aria-selected="true"`; while the end
  is open, only the start has. The name of a range's start and end cells
  says so (`labels.calendar.rangeStart`, `rangeEnd`). Completing a range is
  announced politely with both dates, through the
  [announcer](../engines/announcer.md).
- **`week` mode**: the list of weeks (`calendar.grid`) has
  `role="listbox"`; each `calendar.week` is an `option` named by
  `labels.calendar.weekOf` and its date span ("Week 10, 2 to 8 March
  2026"), with `aria-selected`. The weekday header row, the week numbers
  and the days inside a row are hidden from assistive technology: the
  option's name already says all of it.
- **`month` mode**: `calendar.grid` is a `grid` named by the year, each
  `calendar.row` a `row`, and each of the twelve cells a focusable
  `gridcell` named by month and year, with `aria-selected`; the current
  month has `aria-current="date"`.
- Previous and next are buttons named from config. At a bound they have
  `aria-disabled="true"` and stay in the tab order.
- `readonly` sets `aria-readonly` on the grid or the week list.
- `required`: the `group`, `grid` and `listbox` roles do not all define
  `aria-required`. Where the role lacks it, the label carries the visually
  hidden text `labels.field.requiredText`, as the
  [field engine](../engines/field.md#marker) defines for every such
  control.
- Changing the month with the header controls announces the new month
  politely, through the [announcer](../engines/announcer.md).
- Deviation from the practices: days ruled out by `min` and `max` are not
  focusable, where the practices keep every cell reachable. The bounds are
  stated in the field's description by whoever sets them.

## Forms

- With a `name`, a hidden input carries the value: `YYYY-MM-DD` in `date`
  mode, `YYYY-Www` in `week` mode, `YYYY-MM` in `month` mode; an empty
  string when nothing is chosen.
- `range` mode takes `startName` and `endName` instead and submits two
  `YYYY-MM-DD` fields; an open end submits an empty string. `name` is
  ignored in `range` mode, with a development warning.
- `disabled` removes it from the submission; `readonly` does not.
- A form reset returns it to `defaultValue`, or to the value at mount, and
  moves the view to show it.

## Styling hooks

**Attributes**: `data-ui` on every part. On the root: `data-field`,
`data-size`, `data-mode`. On cells and week rows, besides the ARIA states:
`data-active`, `data-outside` (a neighbouring month's day), `data-weekday`
(`1` to `7`), and in `range` mode `data-range-start`, `data-range-end`,
`data-in-range` and `data-preview`. Today is styled from
`aria-current="date"`, selection from `aria-selected`, and the
navigation buttons at a bound from `aria-disabled`; none of these has a
`data-…` twin.

**Recipe** (`recipes.calendar`): `base`; `sizes.sm` / `md` / `lg`; and
under `parts`: `control`, `header`, `previous`, `next`, `monthSelect`,
`yearSelect`, `months`, `month`, `title`, `grid`, `weekdays`, `weekday`,
`week`, `row`, `weekNumber`, `cell`.

Draws on the shared `field` recipe, and on `pressable` for cells and the
navigation buttons. The selects in the header are `Select` instances and
take their look from `recipes.select`; `monthSelect` and `yearSelect` only
adjust them (no border at rest, tighter padding).

**Component tokens**: `--ui-calendar-cell-size` (defaults to the current
control height), `--ui-calendar-gap`.

## Configuration

- `defaults.Calendar` — default props.
- Labels (`labels.calendar`): `previousMonth` ("Previous month"),
  `nextMonth` ("Next month"), `previousYear` ("Previous year"), `nextYear`
  ("Next year"), `month` ("Month"), `year` ("Year"), `week` ("Wk", the
  column header), `weekOf` (`(week, year) => "Week 10, 2026"`),
  `rangeStart` ("Start of range"), `rangeEnd` ("End of range"),
  `rangeSelected` (`(start, end) => "Selected 3 March to 7 March 2026"`,
  the announcement).
- Icons: `chevronLeft`, `chevronRight`.
- Month and weekday names and the first day of the week come from the
  locale in config.

## Usage sketches

```svelte
<!-- A day -->
<Calendar label="Delivery date" bind:value={date} min={tomorrow} />

<!-- A range over two months, submitted with a form -->
<Calendar
  label="Stay"
  mode="range"
  months={2}
  bind:value={stay}
  startName="arrival"
  endName="departure"
  isDateDisabled={isBooked}
/>

<!-- A week, label kept for screen readers only -->
<Calendar label="Week" labelPlacement="hidden" mode="week" bind:value={week} />

<!-- A custom day cell, snippet passed as an attribute -->
<Calendar label="Shift" bind:value={date} day={dayWithDot} />
```

## Decisions

- **One component, four modes.** v0 had three panels that repeated the
  header, the navigation, the bounds handling and the focus handling. The
  differences are what a pick means and how the grid is laid out.
- **`mode`** is a new prop name, outside the shared vocabulary. `selection`
  is taken (a `Select` snippet), and `granularity` (used by `TimeInput`)
  cannot express a range.
- **`visibleMonth`** is a new bindable, with its `onvisiblemonthchange`
  callback. v0 derived the view from the active day and offered no way to
  set or observe it. `months` is the count of panels.
- **`weekNumbers`, not `showWeekNumbers`** (v0): a boolean names the
  feature.
- **Bounds use the value's format.** A month picker bounded by
  `min="2026-03"` reads naturally and matches native inputs and v0.
- **`isDateDisabled` keeps one signature in every mode.**
- **The header choosers are the library's `Select`**, not native selects
  as in v0 (D4). Carried over from v0: going back three years and five
  months should be two picks, not forty-one presses.
- **Week mode always starts on Monday.** Carried over from v0: a row has
  to be an ISO week for "choose this row" to mean anything. In the other
  modes the rows may start on any day and the week number comes from the
  row's Thursday.
- **Week mode is a listbox, the others are grids.** Carried over from v0:
  the thing chosen is a row, and a listbox of rows says that directly.
- **A day is a grid cell, not a button in a cell.** The grid pattern needs
  rows of cells that can carry `aria-selected`; a button role cannot, and
  a button nested in every cell doubles what a screen reader steps
  through. v0 used buttons.
- **A cell is named by its content, and the number in it is hidden from
  assistive technology.** The cell holds its full date as visually hidden
  text and has no `aria-label`. VoiceOver reads what a cell holds after an
  `aria-label`: "Sunday, March 8, 2026 8" with the number in it, and
  "Sunday, March 8, 2026 blank" with the number hidden. Named by its
  content it says "Sunday, March 8, 2026", once, and NVDA says the same
  with the state and the place ("not selected, row 3, Sunday, column 1").
  The same holds for a month in the year view. What a `day` snippet renders
  comes after the date in the cell's name, for every reader alike: what
  only repeats the number is marked `aria-hidden` by the snippet. (Heard by
  the screen reader check, 2026-12-05.)
- **Navigation buttons at a bound are `aria-disabled`, not disabled**, so
  holding "next" until the last month never drops focus out of the
  calendar.
- **`fixedWeeks` defaults to on.** A popup that changes height as the
  month changes moves the buttons under the pointer.
- **A reversed second pick swaps the ends** instead of restarting. It is
  one click fewer and never leaves a range the wrong way round.
- **No private "pending range".** The first pick is written to `value`
  with an open end, so what is shown is always what is bound.
- **No `locale` prop** (v0 had one). The locale is config, which can be
  set for a subtree.
- **No `onselect`** (v0). `onvaluechange` and `onvaluecommit` cover it.
- Carried over from v0: the tab stop is always on a reachable cell
  (clamped into the bounds); days ruled out by `isDateDisabled` stay
  focusable; malformed bounds are ignored instead of poisoning every
  comparison; focus is parked on the grid while cells are replaced so a
  fast key press is never lost.

Corrections made while building (D30):

- **Today is known once the calendar has mounted,** unless `today` is given. A
  server does not know the reader's day and marks none, so nothing changes as
  the page hydrates around midnight elsewhere.
- **The state counts in dates whatever the unit is.** A week is its Monday and
  a month its first day; the value keeps the format of its mode. One state
  class serves the calendar and every picker with a calendar in its popup.
- **Cells are keyed by their place in the grid, not by their date.** The cell
  under the keyboard is not taken away when the month changes, and after a key
  the calendar moves focus to the active cell whatever became of the old one.
- **A day that two panels draw is a real day in the panel of its own month.**
  Its copy among the neighbour's outside days (`data-twin`) is no tab stop, is
  not marked as selected and cannot be chosen.
- **The size of a cell is one property, `--calendar-cell`,** set from
  `--ui-calendar-cell-size` (default: the control height of the size) and
  never less than the hit target on a coarse pointer. The gap between cells is
  `--ui-calendar-gap`.
- **In a sheet a day is at least the hit target tall, whatever the pointer
  says.** A sheet is what a phone gets, and a phone that reports a fine
  pointer is still a finger.
- **In a header that is squeezed, the month's name is what gives.** The year
  is never cut.
- **`form` is a prop:** the id of the form the hidden inputs belong to, for a
  calendar that does not stand inside it.
- **The horizontal arrows turn around where text runs from the right.**
- **A value on a day that is ruled out, or a bound that cannot be read, is no
  error.** The day shows as selected, and a malformed `min` or `max` is
  ignored.
- **The element with the field's id takes focus from a script.** It is no
  tab stop, and it hands the focus on to the day the keyboard is on. A
  form that moves focus to its first field with a message knows only that
  element; without this a refused submit left the focus where it was.

## Acceptance checklist

- [x] Renders label, description and error per the field contract; the
      `id` lands on the control.
- [x] Each mode binds its value type and writes `null` (or an empty range)
      when empty.
- [x] Every row of every key table behaves as written, including clamping
      at `min` and `max` and at short months.
- [x] Holding `PageDown` for many months never drops a key press or lets
      focus fall to the page.
- [x] `visibleMonth` binds both ways; `onvisiblemonthchange` fires for
      user navigation only; an outside change of `value` moves the view.
- [x] Month and year selects jump; out-of-bounds months are disabled; the
      year list follows the bounds.
- [x] Previous and next at a bound are `aria-disabled`, keep focus and do
      nothing; reaching the bound inside a picker's popup does not close
      it.
- [ ] Grid roles: `grid`, `row`, `columnheader`, `rowheader` and focusable
      `gridcell`s; a screen reader's table navigation reads weekday and week
      number with each day.
      The roles and the names of the cells, the rows and the headers are
      tested. Heard on GitHub's runners on 2026-12-05, under VoiceOver with
      WebKit and NVDA with Chromium and with Firefox: the table by the month's
      name, each day in full, and from NVDA its row, its weekday and its
      column where they change ("Sunday, March 8, 2026, not selected, row 3,
      Sunday, column 1"). VoiceOver says "table 7 columns, 7 rows" and the
      day. Week numbers, and a reader's own table navigation, have not been
      heard.
- [x] `aria-selected` is on the selected day, and in `range` mode on every
      day from start to end, with `aria-multiselectable` on the grid.
- [x] At a 320 CSS px viewport the grid fits without scrolling sideways,
      with and without week numbers.
- [x] Range: first pick, preview on hover and on keyboard focus, second
      pick, reversed second pick, one-day range; commit fires only when
      complete.
- [x] Days outside the bounds are unreachable; `isDateDisabled` days are
      reachable and cannot be chosen; a set value on such a day still
      shows as selected.
- [x] Week mode starts on Monday for every locale and shows ISO week
      numbers; week numbers in `date` mode are right for a Sunday-first
      locale.
- [x] `months={2}`: both panels move together; an outside day is
      selectable in one panel only; one panel when the container is
      narrow.
- [x] Hidden input submits the documented string per mode; `startName`
      and `endName` in range mode; reset restores the reset target.
- [x] `disabled` and `readonly` behave as specified.
- [ ] ARIA per mode matches the Accessibility section, checked with a screen
      reader in each supported browser.
      The wiring of each mode is tested. Heard on GitHub's runners on
      2026-12-05, under VoiceOver with WebKit and NVDA with Chromium and with
      Firefox, in the day mode: as the item above, and "selected" from NVDA
      for `Enter` on a day. VoiceOver says nothing for that `Enter`. The week,
      month and range modes have not been heard.
- [x] 44 px cells on a coarse pointer.
- [x] Server-renders the month of the value with no hydration warning,
      with and without `today`.
- [x] Light and dark; both densities; all three sizes.

## Open questions

| #    | Question                                                                                     | Leaning                                                                      |
| ---- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| CAL1 | Should the year select be replaced by a year grid for long ranges (a birth date, 120 years)? | Not in 1.0. The select supports typeahead, so typing "1987" finds it.        |
| CAL2 | Should a range be refused when it spans days ruled out by `isDateDisabled` (bookings)?       | No by default; ends only. Add an opt-in prop when a booking screen needs it. |
| CAL3 | Multiple separate dates (`value: IsoDate[]`) as a fifth mode?                                | Later. Nothing in the catalogue needs it.                                    |
