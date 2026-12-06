# DatePicker

Status: Built (2026-12-04) · Tier 1.0 · Phase 5 · v0: forms `DatePickerInput`, moved
to core and rebuilt without a native input

## Purpose

A date field: typed entry in segments, plus a button that opens a calendar
to pick from. The calendar is the library's own on every device (D4): an
anchored popup on larger screens, a bottom sheet on compact ones.

`DatePicker` is a [`DateInput`](./date-input.md) and a
[`Calendar`](./calendar.md) put together. This spec only describes what the
combination adds; everything about the segments is in the `DateInput` spec
and everything about the grid is in the `Calendar` spec.

Use something else when:

| Need                                              | Use                                                                                    |
| ------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Typed entry only (a date the user knows by heart) | [`DateInput`](./date-input.md)                                                         |
| A calendar that is always visible                 | [`Calendar`](./calendar.md)                                                            |
| A start and an end date                           | [`DateRangePicker`](./date-range-picker.md)                                            |
| A month or an ISO week                            | [`MonthPicker`](./month-picker.md), [`WeekPicker`](./week-picker.md)                   |
| A date and a time                                 | `DateTimePicker` (tier 1.x); until then a `DatePicker` and a `TimePicker` side by side |

## Anatomy

The field parts of the
[field contract](../../conventions.md#8-the-field-contract), the box parts
of [`DateInput`](./date-input.md#anatomy) under this component's name
(`date-picker.control`, `.leading`, `.input`, `.segment`, `.literal`,
`.trailing`, `.clear`), plus:

| Part         | `data-ui`                  | Element    | Notes                                                                              |
| ------------ | -------------------------- | ---------- | ---------------------------------------------------------------------------------- |
| Root         | `date-picker`              | `<div>`    | The field wrapper. Takes `class`.                                                  |
| Button       | `date-picker.button`       | `<button>` | The calendar button at the end of the box. Opens and closes the popup. A tab stop. |
| Popup        | `date-picker.popup`        | `<div>`    | Top layer. Anchored panel, or the content of a bottom sheet. Holds a `Calendar`.   |
| Footer       | `date-picker.footer`       | `<div>`    | Only with `todayButton`, the `footer` snippet, or in the sheet when clearable.     |
| Today        | `date-picker.today`        | `<button>` | Only with `todayButton`.                                                           |
| Clear action | `date-picker.clear-action` | `<button>` | Sheet presentation only, when clearable and a value is set. In the footer.         |

The calendar inside the popup is a real `Calendar` and keeps its own
`calendar.…` parts.

In the sheet presentation the chrome around the popup (backdrop, handle,
heading, close button) is the [`Sheet`](./sheet.md)'s and carries the
sheet's part names (`sheet.title`, `sheet.close`, …). This component has no
parts of its own for it
([presentation engine](../engines/presentation.md#what-changes-in-the-sheet-presentation)).
Its footer is placed in the sheet's fixed footer area.

## API

### Types

`IsoDate`, `IsoMonth` and `CalendarDay` come from the
[calendar engine](../engines/calendar.md); `DateInputDetail` from
[`DateInput`](./date-input.md#types).

```ts
type DatePickerCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "select"
  | "swipe";
```

### Props

Rest props go to the input group (`date-picker.input`).

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `icon`, `leading`, `trailing`, `class`, `classes`,
`ref`. No `placeholder`.

**From `DateInput`**, unchanged: `value` (bindable), `defaultValue`, `min`,
`max`, `isDateDisabled`, `clearable`.

**From `Calendar`**, passed to the calendar in the popup: `visibleMonth`
(bindable), `weekNumbers`, `fixedWeeks`, `firstDayOfWeek`, `today`.

**From the overlay contract**, with these defaults: `open` (bindable,
`false`), `placement` (`"bottom-start"`), `offset`, `flip`, `shift`,
`viewportPadding`, `matchAnchorWidth` (`false`), `presentation`
(`"auto"`), `closeOnEscape`, `closeOnOutsidePress`, `closeOnFocusOut`
(`true`), `closeOnSelect` (`true`), `keepMounted`.

**Its own:**

| Prop          | Type      | Default | Notes                                     |
| ------------- | --------- | ------- | ----------------------------------------- |
| `todayButton` | `boolean` | `false` | Adds a "Today" action under the calendar. |

### Snippets

| Snippet    | Argument                                | Notes                                                        |
| ---------- | --------------------------------------- | ------------------------------------------------------------ |
| `leading`  | —                                       | Field contract.                                              |
| `trailing` | —                                       | Field contract. Sits before the clear and calendar buttons.  |
| `day`      | as [`Calendar`](./calendar.md#snippets) | Passed to the calendar.                                      |
| `footer`   | `{ close }`                             | Content under the calendar, after the "Today" action if any. |

### Callbacks

| Callback               | Arguments                                   | Notes                                                       |
| ---------------------- | ------------------------------------------- | ----------------------------------------------------------- |
| `onvaluechange`        | `(value, DateInputDetail)`                  | From typing and from picking.                               |
| `onvaluecommit`        | `(value, DateInputDetail)`                  | As `DateInput`, and immediately for a pick in the calendar. |
| `onopenchange`         | `(open, { reason: DatePickerCloseReason })` |                                                             |
| `onvisiblemonthchange` | `(month, {})`                               | From the calendar.                                          |

### Exported methods

| Method    | Notes                              |
| --------- | ---------------------------------- |
| `focus()` | As `DateInput`: focuses a segment. |

## Behavior

### Opening and closing

- The popup opens from the calendar button (by pointer, or with `Enter`
  or `Space` when it has focus) and from `Alt+ArrowDown` in the field. It
  does not open when the field merely receives focus or is pressed: the
  field is for typing.
- It closes on choosing a day (`closeOnSelect`), `Escape`, a press outside
  the field and popup, focus leaving both, the calendar button, and, in
  the sheet, the close button, the backdrop and a swipe down.
- The field and its box are part of the control: pressing or focusing the
  segments while the popup is open does not close it.

### Field and calendar together

- Both show the same `value`. A complete date typed in the field selects
  that day in the open calendar and moves its view there. An incomplete
  field leaves the calendar's selection empty.
- When the popup opens, the calendar shows the month of the value, else of
  today, and focus moves to its active cell
  ([focus scope](../engines/focus-scope.md#initial-focus)).
- Choosing a day writes `value`, replaces whatever was typed in the
  segments, fires `onvaluechange` and `onvaluecommit`, and (with
  `closeOnSelect`) closes the popup and returns focus to the field.
- With `closeOnSelect={false}` the popup stays open after a pick; pair it
  with a `footer` that has a Done action.
- `min`, `max` and `isDateDisabled` are given to the calendar, where they
  decide what can be picked, and to the field, where they behave as in
  [`DateInput`](./date-input.md#bounds).
- Moving focus between the field and the popup is not leaving the control,
  so it does not commit. The typed value commits when focus leaves both.

### The footer

- `todayButton` adds a "Today" action. It picks today's date exactly as
  pressing that day would. It is disabled when today is ruled out.
- The `footer` snippet adds anything else; `close()` closes the popup.

### States

- `disabled`: field and button cannot be focused; the popup cannot open.
- `readonly`: the field can be focused and read; the button does not open
  the popup.
- An open popup closes if the control becomes disabled or read-only.

### Small screens and touch

On a compact viewport the popup is a bottom sheet
([presentation engine](../engines/presentation.md)):

- The field's `label` is the sheet's heading.
- The calendar takes the sheet's width; cells are at least 44 px.
- The footer is fixed at the bottom of the sheet. When `clearable` and a
  value is set, it also offers a "Clear" action
  (`date-picker.clear-action`, named by `labels.datePicker.clear`), which
  empties the field and closes the sheet.
- Opening the sheet does not raise the on-screen keyboard: focus goes to
  the grid, not to the segments.
- The month and year selects in the calendar's header open as sheets above
  this one.
- Typing in the field stays possible; the sheet is opened only by the
  button.

## Keyboard

**In the field**: every key of [`DateInput`](./date-input.md#keyboard),
plus:

| Key                | Action                                                                                                                                                |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Alt+ArrowDown`    | Opens the popup and moves focus to the active day.                                                                                                    |
| `Tab`, `Shift+Tab` | The segments are one tab stop and the calendar button is the next. From the segments `Tab` goes to the button; from the button it leaves the control. |

**On the calendar button**

| Key              | Action                                                                  |
| ---------------- | ----------------------------------------------------------------------- |
| `Enter`, `Space` | Opens the popup and moves focus to the active day; closes it when open. |

**In the popup**: every key of [`Calendar`](./calendar.md#keyboard), plus:

| Key                | Action                                                                                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Enter`, `Space`   | On a day: chooses it and, with `closeOnSelect`, closes.                                                                                                           |
| `Escape`           | Closes without changing the value; focus returns to the field.                                                                                                    |
| `Alt+ArrowUp`      | The same as `Escape`.                                                                                                                                             |
| `Tab`, `Shift+Tab` | Through the header controls, the grid and the footer. In the popover presentation, moving past either end leaves the popup and closes it; in the sheet it cycles. |

## Accessibility

- Follows the ARIA Authoring Practices date picker dialog pattern.
- The calendar button has a name from config, `aria-haspopup="dialog"`,
  `aria-expanded`, and `aria-controls` while open. It is a tab stop, as in
  the pattern and as the
  [field engine](../engines/field.md#box-controls) rules for a built-in
  button that opens a popup: someone using a keyboard or a switch can
  reach the button they see. `Alt+ArrowDown` in the segments remains as a
  shortcut and is exposed there with `aria-keyshortcuts`.
- In the popover presentation the popup has `role="dialog"` and is named
  by the field label. The calendar inside takes the same name with its own
  label hidden.
- In the sheet presentation the sheet is the dialog: modal, with
  `aria-modal="true"`, named by its heading (the field label). The popup
  inside it is then a plain container, so there is one dialog, not two.
- The error is referenced from the first segment as well as from the
  group, as in [`DateInput`](./date-input.md#accessibility).
- Deviation from the pattern: the dialog is not modal in the popover
  presentation, like every other anchored popup in the library.
- After a pick, focus returns to the field and the new date is what the
  segments announce.

## Forms

As [`DateInput`](./date-input.md#forms): one hidden input, `YYYY-MM-DD`,
an empty string when empty or incomplete. Nothing in the popup takes part
in the form, and navigating the calendar fires no `input` or `change`
event on a surrounding `<form>`.

## Styling hooks

**Attributes**: those of [`DateInput`](./date-input.md#styling-hooks) on
the root and segments. On the popup: `data-state`, `data-placement`,
`data-presentation`.

**Recipe** (`recipes.datePicker`): `base`; `sizes.sm` / `md` / `lg`; and
under `parts`: `control`, `leading`, `input`, `segment`, `literal`,
`trailing`, `clear`, `button`, `popup`, `footer`, `today`, `clearAction`.

Draws on the shared `field` and `control` recipes for the box, and `popup`
for the popup. In the sheet presentation the surface and its chrome are
styled by the shared `sheet` recipe. The calendar inside is styled by
`recipes.calendar`.

**Component tokens**: none.

## Configuration

- `defaults.DatePicker` — default props.
- Labels (`labels.datePicker`): `open` ("Open calendar"), `today`
  ("Today"), `clear` ("Clear", the name of the clear button in the box and
  the text of the Clear action in the sheet). Segment placeholders and
  names are `labels.dateInput`'s; the calendar's strings are
  `labels.calendar`'s; the sheet's close button is `labels.sheet.close`.
- Icons: `calendar`, `close`.

## Usage sketches

```svelte
<!-- The common case -->
<DatePicker label="Due date" bind:value={due} name="due" />

<!-- Bounded, with week numbers and a Today action -->
<DatePicker
  label="Delivery"
  bind:value={delivery}
  min={tomorrow}
  isDateDisabled={isHoliday}
  weekNumbers
  todayButton
/>

<!-- Stay open until Done -->
<DatePicker label="Date" bind:value={date} closeOnSelect={false}>
  {#snippet footer({ close })}
    <Button variant="primary" onclick={close}>Done</Button>
  {/snippet}
</DatePicker>
```

## Decisions

- **In core, under the plain name** (D9). v0 had the field in the forms
  package as `DatePickerInput` and the grid in core as `DatePicker`.
- **No native input underneath.** v0 kept a native date input as the
  visible control and form carrier and overlaid a button on it. That
  brought the browser's own segment UI, native pickers on mobile, and a
  Firefox exception where the native icon could not be hidden. The
  segments are now the library's own and a hidden input carries the value.
- **A pick writes `value` like any other change.** v0 wrote the DOM value
  and dispatched a synthetic `input` event so a form framework's listeners
  would notice. Bridging to a form framework is the forms package's job
  and goes through the callbacks.
- **Calendar navigation is invisible to a surrounding form.** Carried over
  from v0, where the header dropdowns' bubbling events were mistaken for
  edits and triggered validation.
- **The popup does not open on focus.** Tabbing through a form should not
  open and close a panel at every date field, and the arrow keys in the
  field belong to the segments.
- **The calendar button is a tab stop.** A first draft kept it out of the
  tab order because `Alt+ArrowDown` does the same; the accessibility
  review pointed out that a sighted keyboard or switch user then sees a
  button they cannot reach and has no way to discover the shortcut. It
  also matches the ARIA date picker pattern.
- **Calendar props are flat on the picker** (`weekNumbers`, not
  `calendarProps={{ … }}`): props first.
- **`todayButton`** is a new boolean, named after the feature it adds.
  Clearing needs no prop of its own: it is `clearable`.
- **`closeOnSelect` defaults to on.** Choosing a day is the end of the
  task in almost every use.

Corrections made while building (D30):

- **Focus returns to the segment it was on when the popup opened,** and to the
  field's tab stop when it was opened from the button.
- **The popup opens on the month of the value, else on today's, every time,**
  wherever it was left the time before. That fires no `onvisiblemonthchange`.
- **A pick settles at once:** it writes the value, replaces what was typed and
  commits. Picking what is already chosen changes and commits nothing, and
  still closes.
- **The Today action is disabled while today is unknown** (before the
  component has mounted, without `today`) and while today cannot be chosen.
- **The button is named by `labels.datePicker.open`.** It is `disabled` with
  the field. In a read-only field it stays a tab stop with
  `aria-disabled="true"` and opens nothing. A press on it with a pointer never
  takes focus from the segments.
- **The segments name `Alt+ArrowDown` in `aria-keyshortcuts` only while the
  field can be changed.** `Alt+ArrowUp` closes with the reason `"escape"`.
- **In the sheet the footer is the sheet's (`sheet.footer`).** The Clear
  action (`date-picker.clear-action`) is offered there only, and closes with
  the reason `"select"`. Beside the box the clear button of the field is what
  clears.
- **The calendar in the popup is the `Calendar`'s panel without its field:**
  `calendar` around `calendar.control`, a group. In a sheet it is as wide as
  the sheet (`data-fill`), with days at least the hit target tall.
- **A list of the calendar's header is a layer of its own.** It opens over the
  popup, as a sheet over the sheet on a compact viewport, and choosing from it
  leaves the picker open.
- **After an outside press on a spot that takes no focus, focus goes back to
  the field.** Chromium then reports the commit at once; Firefox and WebKit
  report it when the field is left. The difference is known and not fixed.
- **`form` is a prop,** added on 2026-12-06 with
  [`DateInput`](./date-input.md#decisions)'s: outside its form's element
  the control was not in the form's data.

## Acceptance checklist

- [ ] Everything in the [`DateInput` checklist](./date-input.md#acceptance-checklist)
      holds for the field.
      The field is drawn by the code that draws `DateInput`, and the tests of
      both run it. What is open in that list is open here.
- [x] Opens from the button (pointer, `Enter`, `Space`) and
      `Alt+ArrowDown`; not from focus or a press on the field.
- [x] Tab order: the segments (one stop), then the calendar button, then
      out; the clear button is not a tab stop.
- [x] On open, the view shows the value's month (else today's) and focus
      is on the active day.
- [x] A pick writes `value`, replaces typed leftovers, fires change and
      commit, closes, and returns focus to the field.
- [x] A complete typed date selects that day in the open calendar and
      moves its view; pressing the field does not close the popup.
- [x] Commit fires when focus leaves the field and the popup, not when it
      moves between them.
- [x] `closeOnSelect={false}` keeps the popup open; `footer`'s `close()`
      closes it.
- [x] `todayButton` picks today and is disabled when today is ruled out.
- [x] `Escape` closes only this popup, also inside a `Dialog` or
      `Popover`, and leaves the value unchanged.
- [x] `disabled` and `readonly` prevent opening; becoming either closes an
      open popup.
- [x] `bind:open` and `onopenchange` with every reason.
- [x] Calendar navigation inside a `<form>` fires no `input` or `change`
      event on the form.
- [ ] Compact viewport: a sheet with the label as heading, 44 px cells, a
      fixed footer with Clear when clearable, and no keyboard raised. The
      sheet's chrome carries the `sheet.*` part names, and the sheet is the
      only dialog.
      All of it is tested but the keyboard itself, which no test browser has:
      focus goes into the sheet and to no text field. On a phone it has not
      been looked at.
- [x] The month and year selects work inside the popup and inside the
      sheet.
- [ ] ARIA wiring matches the Accessibility section in both presentations,
      checked with a screen reader.
      The wiring is tested in both presentations. Heard on GitHub's runners on
      2026-12-05, under VoiceOver with WebKit and NVDA with Chromium and with
      Firefox, in the popover: the button ("Open calendar, button, collapsed,
      opens dialog"), the dialog and the month's table by their names, each
      day in full with "current date" on today's, and the field's first
      segment with its new value after `Enter`. The sheet has not been heard.
- [x] Same height as `TextInput` at each size; light and dark; both
      densities.
- [x] Server-renders the closed field with the value and hydrates without
      warnings.

## Open questions

| #   | Question                                                                                                             | Leaning                                                                                           |
| --- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| DP1 | On a coarse pointer, should a tap anywhere on the field open the sheet, as native mobile date inputs do?             | No in 1.0: one behavior everywhere, and the button has a 44 px hit area. Revisit on real devices. |
| DP2 | Should the calendar button's name include the current value ("Change date, 7 March 2026"), as the ARIA example does? | No. The segments next to it already announce the value.                                           |
