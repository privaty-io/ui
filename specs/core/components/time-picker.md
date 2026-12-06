# TimePicker

Status: Built (2026-12-04) · Tier 1.0 · Phase 5 · v0: new

## Purpose

A time field: typed entry in segments, plus a button that opens a list of
times to pick from. Typing accepts any minute; the list is a shortcut to
the common ones.

`TimePicker` is a [`TimeInput`](./time-input.md) with a popup. This spec
only describes what the popup adds.

Use something else when:

| Need                                             | Use                                |
| ------------------------------------------------ | ---------------------------------- |
| Typed entry only                                 | [`TimeInput`](./time-input.md)     |
| A fixed set of slots and nothing else (bookings) | `Select` with the slots as options |
| A date and a time                                | `DateTimePicker` (tier 1.x)        |

## Anatomy

The field parts of the
[field contract](../../conventions.md#8-the-field-contract), the box parts
of [`TimeInput`](./time-input.md#anatomy) under this component's name
(`time-picker.control`, `.leading`, `.input`, `.segment`, `.literal`,
`.trailing`, `.clear`), plus:

| Part         | `data-ui`                  | Element    | Notes                                                                               |
| ------------ | -------------------------- | ---------- | ----------------------------------------------------------------------------------- |
| Root         | `time-picker`              | `<div>`    | The field wrapper. Takes `class`.                                                   |
| Button       | `time-picker.button`       | `<button>` | The clock button at the end of the box. Opens and closes the popup. A tab stop.     |
| Popup        | `time-picker.popup`        | `<div>`    | Top layer. Anchored panel, or the content of a bottom sheet.                        |
| Listbox      | `time-picker.listbox`      | `<div>`    | The scrolling list of times.                                                        |
| Option       | `time-picker.option`       | `<div>`    | One time.                                                                           |
| Option check | `time-picker.option-check` | icon       | Marks the selected time.                                                            |
| Footer       | `time-picker.footer`       | `<div>`    | Sheet presentation only, when clearable and a value is set. Holds the Clear action. |
| Clear action | `time-picker.clear-action` | `<button>` | Sheet presentation only, when clearable and a value is set.                         |

In the sheet presentation the chrome around the list (backdrop, handle,
heading, close button) is the [`Sheet`](./sheet.md)'s and carries the
sheet's part names (`sheet.title`, `sheet.close`, …). This component has no
parts of its own for it
([presentation engine](../engines/presentation.md#what-changes-in-the-sheet-presentation)).
Its footer is placed in the sheet's fixed footer area.

## API

### Types

`IsoTime` comes from the [calendar engine](../engines/calendar.md);
`TimeGranularity` and `HourCycle` are the shared types from
[conventions §3](../../conventions.md#shared-types); `TimeInputDetail`
comes from [`TimeInput`](./time-input.md#types).

```ts
type TimePickerCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "select"
  | "swipe";
```

### Props

Rest props go to the input group (`time-picker.input`).

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `icon`, `leading`, `trailing`, `class`, `classes`,
`ref`. No `placeholder`.

**From `TimeInput`**, unchanged: `value` (bindable), `defaultValue`,
`granularity`, `hourCycle`, `min`, `max`, `clearable`.

**From the overlay contract**, with these defaults: `open` (bindable,
`false`), `placement` (`"bottom-start"`), `offset`, `flip`, `shift`,
`viewportPadding`, `matchAnchorWidth` (`true`), `presentation`
(`"auto"`), `closeOnEscape`, `closeOnOutsidePress`, `closeOnFocusOut`
(`true`), `closeOnSelect` (`true`), `keepMounted`.

**Its own:**

| Prop   | Type     | Default | Notes                                                                                                          |
| ------ | -------- | ------- | -------------------------------------------------------------------------------------------------------------- |
| `step` | `number` | `30`    | Minutes between the times in the list. Also what the arrow keys move the minute segment by, as in `TimeInput`. |

### Snippets

`leading` and `trailing`, per the field contract.

### Callbacks

| Callback        | Arguments                                   | Notes                                                     |
| --------------- | ------------------------------------------- | --------------------------------------------------------- |
| `onvaluechange` | `(value, TimeInputDetail)`                  | From typing and from picking.                             |
| `onvaluecommit` | `(value, TimeInputDetail)`                  | As `TimeInput`, and immediately for a pick from the list. |
| `onopenchange`  | `(open, { reason: TimePickerCloseReason })` |                                                           |

### Exported methods

| Method    | Notes                              |
| --------- | ---------------------------------- |
| `focus()` | As `TimeInput`: focuses a segment. |

## Behavior

### The list

- Holds the times from `min` to `max`, every `step` minutes, counted from
  `min` (from 00:00 without a `min`). Without bounds it covers the whole
  day. When `min` is later than `max`, it runs from `min` through midnight
  to `max`.
- Each time is shown as the field would show it: in the locale's format
  and the control's hour cycle.
- The option equal to the value is selected and has a check mark. A value
  that is not on the step (14:10 with a 30 minute step) selects nothing.
- Navigation, typeahead and scrolling are the
  [collection engine's](../engines/collection.md#navigation), which names
  this list: a roving tab stop, single selection, typeahead, and no
  wrapping at the ends, as in a `Listbox`. Typeahead matches the displayed
  text, so typing `14` jumps to 14:00.
- The list is meant for coarse steps. A `step` that produces more than a
  few hundred rows (a whole day in single minutes is 1440) is a
  development warning; narrow the bounds or raise the step.

### Opening and closing

- The popup opens from the clock button (by pointer, or with `Enter` or
  `Space` when it has focus) and from `Alt+ArrowDown` in the field, not
  from focusing or pressing the field.
- On open, focus moves into the list: to the selected time; else to the
  time nearest the value when it is off the step; else to the time nearest
  the current time. That option is scrolled into view.
- Choosing a time writes `value` (with `00` seconds when
  `granularity="second"`), replaces whatever was typed, fires
  `onvaluechange` and `onvaluecommit`, and with `closeOnSelect` closes the
  popup and returns focus to the field.
- It also closes on `Escape`, a press outside the field and popup, focus
  leaving both, the clock button, and in the sheet the close button, the
  backdrop and a swipe down. None of these changes the value.
- Pressing or focusing the segments while the popup is open does not close
  it, and a complete time typed there updates the selection in the list.
- Moving focus between the field and the popup does not commit; the typed
  value commits when focus leaves both.

### States

- `disabled`: field and button cannot be focused; the popup cannot open.
- `readonly`: the field can be focused and read; the button does not open
  the popup.

### Small screens and touch

On a compact viewport the popup is a bottom sheet
([presentation engine](../engines/presentation.md)): the field's `label` is
the heading, rows are at least 44 px tall, and opening it does not raise
the on-screen keyboard. When `clearable` and a value is set, the sheet's
footer offers a "Clear" action (`time-picker.clear-action`, named by
`labels.timePicker.clear`), which empties the field and closes the sheet.

## Keyboard

**In the field**: every key of [`TimeInput`](./time-input.md#keyboard),
plus:

| Key                | Action                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------- |
| `Alt+ArrowDown`    | Opens the popup and moves focus into the list.                                           |
| `Tab`, `Shift+Tab` | The segments are one tab stop and the clock button is the next; then out of the control. |

**On the clock button**

| Key              | Action                                                              |
| ---------------- | ------------------------------------------------------------------- |
| `Enter`, `Space` | Opens the popup and moves focus into the list; closes it when open. |

**In the list**

| Key                     | Action                                                                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `ArrowDown`, `ArrowUp`  | Next or previous time. Stops at the ends.                                                                                                |
| `Home`, `End`           | First or last time.                                                                                                                      |
| `PageDown`, `PageUp`    | Ten times down or up.                                                                                                                    |
| Digits                  | Typeahead on the displayed time.                                                                                                         |
| `Enter`, `Space`        | Chooses the focused time and closes.                                                                                                     |
| `Escape`, `Alt+ArrowUp` | Closes without changing the value; focus returns to the field.                                                                           |
| `Tab`, `Shift+Tab`      | Popover: leaves the popup and closes it without choosing. Sheet: cycles through the list, the Clear action and the sheet's close button. |

## Accessibility

- The field is as [`TimeInput`](./time-input.md#accessibility).
- The clock button has a name from config, `aria-haspopup="listbox"`,
  `aria-expanded`, and `aria-controls` while open. It is a tab stop, per
  the [field engine](../engines/field.md#box-controls): a built-in button
  that opens a popup must be reachable by keyboard. `Alt+ArrowDown` in the
  segments is a shortcut for it, exposed there with `aria-keyshortcuts`.
- The list follows the ARIA listbox pattern: `role="listbox"`, named by
  the field label; each time is an `option` with `aria-selected`. Focus is
  really in the list while it is open (a roving tab stop), because the
  field's segments are spinbuttons and cannot own an active descendant.
- In the sheet presentation the sheet is a modal dialog with the label as
  its heading, and the list sits inside it and keeps its listbox role.
- The error is referenced from the first segment as well as from the
  group, as in [`TimeInput`](./time-input.md#accessibility).
- The check marks are hidden from assistive technology.

## Forms

As [`TimeInput`](./time-input.md#forms): one hidden input, `HH:mm` or
`HH:mm:ss`, an empty string when empty or incomplete. Nothing in the popup
takes part in the form.

## Styling hooks

**Attributes**: those of [`TimeInput`](./time-input.md#styling-hooks) on
the root and segments. On the popup: `data-state`, `data-placement`,
`data-presentation`. On options: `data-active` plus the ARIA states.

**Recipe** (`recipes.timePicker`): `base`; `sizes.sm` / `md` / `lg`; and
under `parts`: `control`, `leading`, `input`, `segment`, `literal`,
`trailing`, `clear`, `button`, `popup`, `listbox`, `option`,
`optionCheck`, `footer`, `clearAction`.

Draws on the shared `field` and `control` recipes for the box, `popup` for
the popup, and `item` for the options, so the list matches a `Select`'s.
In the sheet presentation the surface and its chrome are styled by the
shared `sheet` recipe.

**Component tokens**: `--ui-time-picker-popup-max-height`.

## Configuration

- `defaults.TimePicker` — default props.
- Labels (`labels.timePicker`): `open` ("Open time list"), `clear`
  ("Clear", the name of the clear button in the box and the text of the
  Clear action in the sheet). Segment placeholders and names are
  `labels.timeInput`'s; the sheet's close button is `labels.sheet.close`.
- Icons: `clock`, `check`, `close`.

## Usage sketches

```svelte
<!-- The common case: half hours in the list, any minute by typing -->
<TimePicker label="Meeting starts" bind:value={starts} name="starts" />

<!-- Opening hours in quarter hours -->
<TimePicker label="Pick-up" bind:value={pickup} step={15} min="08:00" max="18:00" />
```

## Decisions

- **Typing is free, the list is a shortcut.** A control that only offers
  the listed slots is a `Select`. Keeping the two apart keeps the value
  type and the validation story simple.
- **A list, not hour and minute columns.** One flat list is the least to
  learn, works with typeahead, and maps directly to the shared listbox
  behavior and the sheet presentation. See TP2.
- **Focus moves into the list.** A `Select` keeps focus on its trigger and
  points at the active option; the segments here are spinbuttons, which
  cannot do that, so the list takes focus like a `Listbox` or a calendar
  grid does.
- **`step` defaults to 30 here and to 1 in `TimeInput`.** It is the same
  prop with the same meaning (the interval the control offers), but a
  one-minute list is useless and a half-hour arrow step is wrong for a
  bare input. This is a deliberate exception to "same prop, same default".
  See TP1.
- **The popup does not open on focus**, for the same reasons as in
  [`DatePicker`](./date-picker.md#decisions).
- **The clock button is a tab stop**, for the same reason as the calendar
  button of [`DatePicker`](./date-picker.md#decisions): what a sighted
  keyboard user can see, they can reach.
- **`matchAnchorWidth` defaults to on**, like `Select`: a list narrower
  than its field looks detached.
- **No disabled times in 1.0.** `min` and `max` bound the list; ruling out
  single slots is what a `Select` of slots is for. See TP3.

Corrections made while building (D30):

- **Beside the box the popup has no role.** The list is the listbox, and it is
  what the button's `aria-controls` names. In a sheet the sheet is the dialog,
  and the list is named by the sheet's heading.
- **The row under a pointer that moves takes focus,** as in a `Menu`: a finger
  does not hover, and the first place the pointer is seen at is no move. A row
  shows a ring only when a key put the focus there (`data-keyboard` on the
  list).
- **The row the list starts on is put in the middle of what scrolls:** the
  list beside the box, the sheet's body in a sheet.
- **Picking the time that is already the value changes and commits nothing,**
  and still closes.
- **More than 300 rows is the development warning.**
- **`Space` belongs to a typeahead that is under way,** and chooses otherwise.
- **No `footer` snippet.** The list has no footer beside the box. In a sheet
  the footer is the sheet's and holds the Clear action.
- **The shell is `DatePicker`'s** in everything else: where focus returns, the
  button, `Alt+ArrowDown` and `Alt+ArrowUp`, and what an outside press does
  ([its spec](./date-picker.md#decisions)).
- **`form` is a prop,** added on 2026-12-06 with
  [`DateInput`](./date-input.md#decisions)'s: outside its form's element
  the control was not in the form's data.

## Acceptance checklist

- [ ] Everything in the [`TimeInput` checklist](./time-input.md#acceptance-checklist)
      holds for the field.
      The field is drawn by the code that draws `TimeInput`, and the tests of
      both run it. What is open in that list is open here.
- [x] The list runs from `min` to `max` in `step` minutes, across midnight
      when `min` is later than `max`, formatted like the field.
- [x] Opens from the button (pointer, `Enter`, `Space`) and
      `Alt+ArrowDown`; not from focus or a press on the field.
- [x] Tab order: the segments (one stop), then the clock button, then out;
      the clear button is not a tab stop.
- [x] On open, focus lands on the selected, nearest or current time, and
      it is scrolled into view.
- [x] Every row of the list's key table behaves as written, including
      typeahead on digits.
- [x] A pick writes `value`, fires change and commit, closes and returns
      focus to the field.
- [x] A value off the step selects nothing and still opens near it.
- [x] A complete typed time updates the selection in the open list.
- [x] `Escape`, outside press and focus leaving close without changing the
      value; `Escape` closes only this popup inside a `Dialog`.
- [x] `disabled` and `readonly` prevent opening.
- [x] `bind:open` and `onopenchange` with every reason.
- [ ] Compact viewport: a sheet with the label as heading, 44 px rows, a
      Clear action when clearable, and no keyboard raised; `Tab` cycles
      through the list, Clear and the close button; the sheet's chrome
      carries the `sheet.*` part names.
      All of it is tested but the keyboard itself, which no test browser has:
      focus goes into the sheet and to no text field. On a phone it has not
      been looked at.
- [x] Listbox wiring matches the Accessibility section, checked with a screen
      reader.
      The wiring is tested in both presentations. Heard on GitHub's runners on
      2026-12-05, under VoiceOver with WebKit and NVDA with Chromium and with
      Firefox, in the popover: the button and that it opens a list, the list
      by the field's label, each time with its place ("22:00, 45 of 48"), and
      the field's first segment with its new value after `Enter`. The sheet
      has not been heard.
- [x] Same height as `TextInput` at each size; light and dark; both
      densities.
- [x] Server-renders the closed field with the value and hydrates without
      warnings.

## Open questions

| #   | Question                                                                                            | Leaning                                                                             |
| --- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| TP1 | Should the list interval be a separate prop, so `step` keeps one default (1) in both time controls? | Keep one prop. If the differing default causes confusion in use, split it then.     |
| TP2 | Hour and minute columns instead of one list, for picking any minute by pointer?                     | Not in 1.0. Typing covers any minute; add a `variant` later if touch users need it. |
| TP3 | A way to rule out single times in the list (`isTimeDisabled`)?                                      | Not in 1.0.                                                                         |
