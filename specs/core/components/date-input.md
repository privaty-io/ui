# DateInput

Status: Built (2026-12-04) · Tier 1.0 · Phase 5 · v0: new (forms `DateInput` wrapped
a native date input)

## Purpose

Typed entry of a calendar date, in separate day, month and year segments,
with no popup. It replaces the native date input, so it looks and behaves
the same in every browser and never shows a browser-drawn picker (D4).

This spec also defines **segmented entry**, which `TimeInput` and every
date and time picker reuse.

Use something else when:

| Need                                             | Use                                                                                                 |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Typed entry plus a calendar to pick from         | [`DatePicker`](./date-picker.md)                                                                    |
| A start and an end date                          | [`DateRangePicker`](./date-range-picker.md)                                                         |
| A time                                           | [`TimeInput`](./time-input.md)                                                                      |
| A date in free text ("next Friday")              | `TextInput` and the project's own parsing                                                           |
| A date the browser should fill in (a birth date) | `TextInput` with `autocomplete="bday"`, until date controls can be autofilled. See [Forms](#forms). |

## Anatomy

`DateInput` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts (root,
`field.label`, `field.marker`, `field.description`, `field.error`) plus:

| Part       | `data-ui`             | Element                    | Notes                                                                                                                                                             |
| ---------- | --------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Root       | `date-input`          | `<div>`                    | The field wrapper. Takes `class`.                                                                                                                                 |
| Control    | `date-input.control`  | `<div>`                    | The box.                                                                                                                                                          |
| Leading    | `date-input.leading`  | wrapper                    | The `icon` or `leading` content.                                                                                                                                  |
| Input      | `date-input.input`    | `<div role="group">`       | Holds the segments. The target element.                                                                                                                           |
| Segment    | `date-input.segment`  | `<span role="spinbutton">` | One per segment. `data-segment` says which. An editable element with a numeric input mode; see [Segments are editable elements](#segments-are-editable-elements). |
| Literal    | `date-input.literal`  | `<span>`                   | The separators between segments. Hidden from assistive technology.                                                                                                |
| Trailing   | `date-input.trailing` | wrapper                    | The `trailing` content.                                                                                                                                           |
| Clear      | `date-input.clear`    | `<button>`                 | Only when clearable and at least one segment is filled.                                                                                                           |
| Form input | —                     | `<input hidden>`           | Only when `name` is given.                                                                                                                                        |

## API

### Types

`IsoDate` comes from the [calendar engine](../engines/calendar.md).

```ts
interface DateInputDetail {
  /** Some segments are filled and some are not; the value is `null`. */
  incomplete: boolean;
  /** The value is ruled out by `min`, `max` or `isDateDisabled`. */
  unavailable: boolean;
}
```

### Props

Rest props go to the input group (`date-input.input`).

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `icon`, `leading`, `trailing`, `class`, `classes`,
`ref`. There is no `placeholder`: each empty segment shows its own.

**Its own:**

| Prop             | Type                         | Default       | Notes                                             |
| ---------------- | ---------------------------- | ------------- | ------------------------------------------------- |
| `value`          | `IsoDate \| null`            | `null`        | Bindable. `null` until every segment is filled.   |
| `defaultValue`   | `IsoDate \| null`            | initial value | Reset target.                                     |
| `min`            | `IsoDate`                    | —             | See [Bounds](#bounds).                            |
| `max`            | `IsoDate`                    | —             |                                                   |
| `isDateDisabled` | `(date: IsoDate) => boolean` | —             |                                                   |
| `clearable`      | `boolean`                    | `!required`   | Shows a clear button while anything is filled in. |

### Snippets

| Snippet    | Argument | Notes                                         |
| ---------- | -------- | --------------------------------------------- |
| `leading`  | —        | Content before the segments (field contract). |
| `trailing` | —        | Content after the segments (field contract).  |

### Callbacks

| Callback        | Arguments                  | Notes                                                                                                                                               |
| --------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onvaluechange` | `(value, DateInputDetail)` | Whenever `value` changes: a date becomes complete, a complete date is edited into another, or it stops being complete (`null`).                     |
| `onvaluecommit` | `(value, DateInputDetail)` | When focus leaves the control or `Enter` is pressed, if the user changed the value or its `incomplete` state; and when the clear button is pressed. |

Moving between segments is not a blur. Typing digits into a segment of an
incomplete date changes nothing bound and fires nothing.

### Exported methods

| Method    | Notes                                                    |
| --------- | -------------------------------------------------------- |
| `focus()` | Focuses the first empty segment, else the first segment. |

## Behavior

### Segments

The box holds one segment for the day, the month and the year, in the
order and with the separators of the locale
([formatting engine](../engines/formatting.md#segments)): `dd/mm/yyyy`,
`mm/dd/yyyy`, `yyyy-mm-dd`. All three are numeric.

- **Empty and filled.** An empty segment shows its placeholder (`dd`,
  `mm`, `yyyy`, from config) in the placeholder color. A filled segment
  shows its number, zero-padded to the segment's width.
- **One tab stop.** The control is a single stop in the tab order. Inside
  it the arrow keys move between segments. `Tab` enters on the segment
  used last (the first one initially) and leaves the control.
- **Pointer.** Pressing a segment focuses it. Pressing anywhere else in
  the box focuses the first empty segment, or the first segment when all
  are filled. Segments are never partially selected; the whole focused
  segment is highlighted.
- **Typing digits** fills the focused segment from the right. A segment is
  complete when it has all its digits, or when no further digit could give
  a valid number (a `4` in the month). Focus then moves to the next
  segment. A digit that would push the segment past its maximum starts the
  segment over with that digit.
- **Auto-advance stays inside the control.** Completing the last segment
  leaves focus on it. Typing never moves focus to another control.
- **Typing a separator** (the locale's, or `/`, `.`, `-`, a space) moves to
  the next segment when the current one has content.
- **Stepping.** `ArrowUp` and `ArrowDown` change the segment by one and
  wrap within its range (31 to 1, December to January) without carrying
  into the neighbouring segment. An empty segment starts from today's
  value for that segment.
- **Years.** One or two typed digits are expanded when focus leaves the
  year segment, by the two-digit rule of the
  [formatting engine](../engines/formatting.md#parsing-pasted-text). The
  calendar engine's year range (0100 to 9999) applies.
- **Dates that do not exist.** The day segment accepts up to 31 while the
  month is unknown. As soon as the three segments name a day that does not
  exist (31 April, 29 February in a common year), the day is lowered to
  the last day of that month. The corrected date is announced politely
  (`labels.dateInput.corrected`) through the
  [announcer](../engines/announcer.md), so the change is not silent for
  someone who cannot see the segment.
- **Clearing.** `Backspace` removes the last digit of the focused segment;
  on an empty segment it moves to the previous one. `Delete` empties the
  focused segment. The clear button empties all of them and keeps focus in
  the control.
- **Pasting** replaces all segments, parsed as a whole per the
  [formatting engine](../engines/formatting.md#parsing-pasted-text). It
  accepts an ISO date, a date in the locale's segment order with any
  separators, and an ISO date-time, of which the date is taken. Anything
  else changes nothing.
- **Copying** copies the date as displayed.
- Paste and copy handling relies on the segments being editable (see
  [Segments are editable elements](#segments-are-editable-elements)): only
  then do all browsers deliver the clipboard events to the focused
  segment.

### Complete and incomplete

- `value` is a date only while all three segments are filled. Otherwise it
  is `null`.
- An _incomplete_ control (some segments filled, some not) keeps showing
  what was typed. It is marked with `data-incomplete` on the root and
  reported as `incomplete: true` in the callbacks' detail, so a validating
  layer can tell "nothing entered" from "half entered". The control itself
  shows no error for it.
- Setting `value` from outside replaces all segments, typed leftovers
  included. Setting it to `null` empties them.

### Bounds

`min`, `max` and `isDateDisabled` do not restrict typing: any real date can
be entered, exactly as it can be assigned to `value`.

- A complete date that they rule out is kept and shown. The root gets
  `data-unavailable` and the callbacks report `unavailable: true`.
- The control does not turn that into an error. Whether it is one, and
  what the message says, is decided by whoever validates and arrives
  through `error`.
- In the pickers the same three props also decide what the calendar
  offers.

### States

- `disabled`: not focusable; not submitted.
- `readonly`: focusable, segments can be moved through and copied, nothing
  can be changed; no clear button; submitted.
- `invalid`: the box takes the invalid style; the error text is linked.

### Floating label

The box always shows the segments' placeholders, so with
`labelPlacement="floating"` the label stays in its floated position
permanently ([field engine](../engines/field.md#floating-labels)).

### Small screens and touch

- Focusing a segment is meant to raise the numeric on-screen keyboard,
  which is why a segment is an editable element with a numeric input mode
  ([below](#segments-are-editable-elements)). Auto-advance means a full
  date is typed as eight digits with no other keys.
- With a touch screen reader, a segment is adjusted with the reader's own
  increment and decrement gesture and typed into with the on-screen
  keyboard. Both are device tests in the acceptance checklist, because
  there is no popup to fall back on.
- The clear button and each segment meet the 44 px hit target on coarse
  pointers; segments get there by extending their hit area vertically to
  the height of the box.
- The platform's own date picker never opens.

### Segments are editable elements

A segment that is merely focusable raises no on-screen keyboard, and an
input mode has no effect on it: both need an input or an element in
editable mode. So each segment is an editable element with a numeric input
mode, with the spinbutton role on top. That choice has consequences the
control has to handle:

- The control handles the text-input events itself and cancels the
  browser's own insertion, so what a segment shows is always what the
  control rendered, never text the browser typed into it.
- The caret and text selection inside a segment are suppressed; the whole
  focused segment is highlighted instead.
- Composition input (an input method editor, some Android keyboards that
  compose even digits) arrives as composition events, not key events. The
  control takes the digits from the committed text and discards the rest.
- Clipboard events are delivered to the focused segment in every browser.
  On an element that is not editable, Firefox dispatches them at the
  document body instead, which is why paste and copy depend on this.
- Spell checking, autocorrection and autocapitalization are switched off
  on segments.

### To verify when building

Device tests, not assumptions:

- That focusing a segment raises the numeric keyboard on iOS Safari and
  Android Chrome, and that digits typed there fill segments and advance,
  including with keyboards that send composition events.
- That a touch screen reader (VoiceOver on iOS, TalkBack) can type into a
  segment and adjust it with its increment and decrement gesture.
- That suppressing the caret and selection does not stop the on-screen
  keyboard from appearing.

## Keyboard

Each segment follows the ARIA spinbutton pattern.

| Key                       | Action                                                                           |
| ------------------------- | -------------------------------------------------------------------------------- |
| Digits                    | Fill the segment; move on when it is complete.                                   |
| `ArrowUp`, `ArrowDown`    | Increase or decrease the segment by one, wrapping.                               |
| `PageUp`, `PageDown`      | Larger steps: 7 days, 3 months, 10 years.                                        |
| `Home`, `End`             | The segment's lowest or highest value.                                           |
| `ArrowLeft`, `ArrowRight` | Previous or next segment. Stops at the ends.                                     |
| Separator characters      | Next segment, when the current one has content.                                  |
| `Backspace`               | Removes the last digit; on an empty segment, moves to the previous one.          |
| `Delete`                  | Empties the segment.                                                             |
| `Enter`                   | Commits the value, then submits the owning form as `Enter` in a text input does. |
| `Tab`, `Shift+Tab`        | Leaves the control.                                                              |
| Paste shortcut            | Replaces the whole date.                                                         |

## Accessibility

- The input is a group named by the field label and described by the
  description and error. The error is also referenced from the first
  segment, because a description on a group is not read reliably when
  focus lands on a child
  ([field engine](../engines/field.md#groups)).
- Each segment has `role="spinbutton"`, a name made of its own label and
  the field's ("Day, Valid from"), `aria-valuemin`, `aria-valuemax`,
  `aria-valuenow`, and `aria-valuetext`: the month's name for the month
  segment, `labels.dateInput.empty` for an empty segment, and the number
  itself for every other one. VoiceOver makes a percentage of a spinbutton
  that has a number and a range and no text.
- `aria-required`, `aria-invalid` and `aria-readonly` are set on the
  segments, which is where the roles allow them.
- The clear button has a name from config and is not a tab stop; with a
  keyboard, clearing is `Backspace` and `Delete` in the segments, which
  expose those keys through `aria-keyshortcuts`
  ([field engine](../engines/field.md#box-controls)).
- A day that the control lowered to fit its month is announced; see
  [Segments](#segments).
- Deviation from native date inputs: `Tab` does not step through the
  segments (see Decisions).

## Forms

- With a `name`, a hidden input carries the value as `YYYY-MM-DD`. An
  empty or incomplete control submits an empty string.
- `disabled` removes it from the submission; `readonly` does not.
- A form reset returns it to `defaultValue`, or to the value at mount, and
  discards typed leftovers.
- `form` is the id of the form the control belongs to, when it does not
  stand inside it. The hidden input carries it, and the reset and `Enter`
  are that form's.
- No constraint attributes are rendered, so the browser never validates
  the date ([field engine](../engines/field.md#no-browser-validation)).
- **Autofill is not supported in 1.0.** The segments are not a native form
  control, so the browser cannot fill in a birth date and the field cannot
  declare that purpose. This is the recorded exception in
  [conventions §12](../../conventions.md#12-accessibility-baseline): a
  field that must support autofill uses a `TextInput` with
  `autocomplete="bday"`. See DI2.

## Styling hooks

**Attributes**: `data-ui` on every part. On the root: `data-field`,
`data-size`, `data-filled` (a complete date), `data-incomplete`,
`data-unavailable`. On a segment: `data-segment` (`day`, `month`, `year`)
and `data-placeholder` while it is empty.

**Recipe** (`recipes.dateInput`): `base`; `sizes.sm` / `md` / `lg`; and
under `parts`: `control`, `leading`, `input`, `segment`, `literal`,
`trailing`, `clear`.

Draws on the shared `field` and `control` recipes, so the box matches
`TextInput` exactly. Digits use tabular figures so segments do not change
width as they are edited.

**Component tokens**: none.

## Configuration

- `defaults.DateInput` — default props.
- Labels (`labels.dateInput`): placeholders `day` ("dd"), `month` ("mm"),
  `year` ("yyyy"); segment names `dayLabel` ("Day"), `monthLabel`
  ("Month"), `yearLabel` ("Year"); `empty` ("Empty"); `clear` ("Clear");
  `corrected` (`(date) => "Changed to 30 April 2026"`, announced when a
  day is lowered to fit its month).
- Icons: `close`.
- Segment order, separators and month names come from the locale in
  config.

## Usage sketches

```svelte
<DateInput label="Invoice date" bind:value={invoiced} name="invoiced" required />

<DateInput label="Valid from" bind:value={from} min={today()} labelPlacement="floating" />

<!-- Turning the control's report into a message is the validator's job -->
<DateInput
  label="Start"
  bind:value={start}
  {min}
  error={startError}
  onvaluecommit={(value, { incomplete, unavailable }) => {
    startError = incomplete ? "Enter a full date" : unavailable ? "Too early" : undefined;
  }}
/>
```

## Decisions

- **Segments, not a text mask and not a native input.** A native date
  input cannot be styled, draws its own picker, and differs per browser;
  v0 had to step aside for Firefox's unhideable calendar icon. A masked
  text field makes the caret and partial deletions unpredictable.
- **Segments are editable elements, with editing taken over by the
  control.** It is the only way to get the numeric on-screen keyboard and
  clipboard events on something that is not an input. The price is
  handling text-input and composition events by hand, which is why the
  on-screen keyboards are device tests.
- **One tab stop.** Native date inputs and some libraries make every
  segment a tab stop, which turns a form with five dates into fifteen
  stops. A composite control is one stop with arrow keys inside, as
  everywhere else in the library (conventions §12). See DI1.
- **`value` is `null` until the date is complete**, and the half-typed
  state is reported, not hidden. v0's native inputs behaved the same way
  (an incomplete native date has an empty value) but gave no signal.
- **Impossible days are corrected, not flagged.** There is then no invalid
  state to represent, store or explain. The correction is announced, since
  a value that changes by itself must not be silent.
- **No autofill in 1.0**, recorded as an exception to the accessibility
  baseline instead of being left implicit. A birth date that the browser
  should fill in is a `TextInput` for now.
- **Bounds do not block typing and the control invents no errors.**
  Carried over from v0: constraints are validated by the schema; the
  control's job is to report (`unavailable`), not to judge.
- **`unavailable` and `incomplete`** are new detail fields and attributes.
  `disabled` was not reused for a ruled-out value because it already means
  the control's own state.
- **`clearable` defaults to `!required`**, the same as `Select`.
- **No `placeholder` prop.** A single hint string has nowhere to go when
  every segment shows its own.
- **`Enter` submits the form.** Segments are not native inputs, so the
  control has to provide what `Enter` in a text field does.
- **Stepping wraps and does not carry.** Carrying 31 into the next month
  on `ArrowUp` makes a slip of the finger change two segments.
- **No `locale` prop.** Config sets it, for a subtree if needed.

Corrections made while building (D30):

- **A segment is an editable element only once the component has mounted.** A
  server writes the spinbuttons without `contenteditable`, so nothing can be
  typed into a page that cannot take it yet.
- **Every insertion is refused in `beforeinput`, and the segment writes its
  own text.** Nothing a browser or an input method inserts stays. What an
  input method composed is read for its digits when the composition ends, and
  the segment's text is put back.
- **The listeners are on the group,** one set for all segments.
- **A year that is being typed is no year.** The date is incomplete, and
  `value` is `null`, until the year has four digits or its segment is left.
  Leaving a segment settles it: that is when a year of two digits is read, and
  when a day its month does not have is lowered.
- **The 29th of February waits for the whole year.** Until the year is known
  it stands, since a leap year would have it.
- **Years run from 0100 to 9999,** the range the calendar engine reads. The
  arrows stop there.
- **Digits are shown as Western digits in every locale,** and digits typed in
  Western, Arabic-Indic, Persian and full-width numerals are read.
- **A character that is no digit is a separator:** from a segment that has
  content it moves to the next one, whichever character the locale writes
  there.
- **An empty segment starts from today for an arrow.**
- **A press beside the segments, or on the label, goes to the first empty
  segment,** and to the first one when none is empty. The tab stop is the
  segment that was used last.
- **Read-only keeps the segments editable elements, with `inputmode="none"`.**
  They take focus, a copy and the keys that move, raise no keyboard, and
  refuse every change.
- **`Enter` settles the segment, commits and submits the form,** with
  `requestSubmit()` after a `flushSync()`: Firefox submits before the page has
  caught up.
- **Reset goes through the field engine's `handleChoiceReset`,** as the choice
  controls do. There is no native input for a form to reset.
- **`form` is a prop,** as the
  [field engine](../engines/field.md#form-participation) says of every
  control. The control was first built without one, its hidden input
  belonging to the form around it. A wired control outside its form's
  element was then missing from the form's data, which the forms package
  found on 2026-12-06. The segment engine takes the id, so the reset it
  listens for and the form `Enter` submits are the named form's.
- **Copy takes the date as the field shows it,** from whichever segment has
  focus, and a paste replaces the whole date. Both were tried with the keys of
  each browser, from one field into another.

## Acceptance checklist

- [x] Renders label, box, description and error per the field contract;
      the `id` lands on the input group.
- [x] Segment order and separators are right for `da`, `en-US`, `en-GB`,
      `de`, `sv` and `ja`.
- [x] Every row of the key table behaves as written.
- [x] Digits fill, complete and advance as specified, including the
      early-completion and start-over cases.
- [x] `value` is `null` until complete; `onvaluechange` fires on
      completion, on each edit of a complete date, and on becoming
      incomplete; never while filling an incomplete date.
- [x] `onvaluecommit` fires on leaving the control, on `Enter` and on
      clear, not when moving between segments, and reports `incomplete`.
- [x] 31 April and 29 February in a common year are lowered to the last
      day of the month, and the corrected date is announced.
- [x] Completing the last segment keeps focus on it; typing never moves
      focus out of the control.
- [x] Two-digit years expand on leaving the segment.
- [x] A date outside `min`/`max` or ruled out by `isDateDisabled` is kept,
      marked `data-unavailable` and reported; no error is shown by the
      control.
- [x] Paste accepts an ISO date, a locale-formatted date and an ISO
      date-time (taking its date), and ignores anything else.
- [x] The control is one tab stop; the clear button is not a tab stop.
- [x] `disabled` and `readonly` behave as specified.
- [x] Hidden input submits `YYYY-MM-DD`, an empty string when empty or
      incomplete; form reset restores the reset target.
- [x] `Enter` submits the owning form.
- [x] Floating label is always floated; top, start, end and hidden work.
- [ ] Spinbutton wiring checked with a screen reader in each supported
      browser; the error is read when focus enters the first segment.
      Each segment's role, name, value and text are tested, and so is the
      error being described by the first segment. Heard on GitHub's runners on
      2026-12-05, under VoiceOver with WebKit and NVDA with Chromium and with
      Firefox: the group with its label and description, each segment by its
      name and the label ("Month Invoice date, spin button"), and its value as
      it is stepped ("12" from NVDA, "December" from VoiceOver). An error has
      not been heard.
- [ ] Numeric on-screen keyboard on iOS and Android, also with a keyboard
      that composes its input; no native picker.
      The segments ask for a numeric keyboard, and text an input method
      composed is tested with events a test made. No phone has typed into it.
- [x] Paste and copy reach the focused segment in Chromium, Firefox and
      WebKit.
- [x] No caret, no partial selection and no browser-inserted text ever
      appears in a segment.
- [ ] VoiceOver on iOS and TalkBack: a full date can be typed digit by
      digit, and a segment can be adjusted with the reader's increment and
      decrement gesture.
      Not tried: no test browser has a screen reader.
- [x] Same height as `TextInput` at each size; light and dark; both
      densities.
- [x] Server-renders the value in the configured locale's order and
      hydrates without warnings.

## Open questions

| #   | Question                                                                                            | Leaning                                                                                                                                                                             |
| --- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DI1 | One tab stop for the whole control (proposed), or one per segment as native date inputs do?         | One. Try it with a screen reader in the playground before it is final.                                                                                                              |
| DI2 | Browser autofill of a birth date needs a real form control with `autocomplete`. Worth doing in 1.0? | Not in 1.0; recorded as an exception in conventions §12, with `TextInput` as the workaround. Add a hidden native control that bridges autofill in 1.x, together with `Select`'s S3. |
| DI3 | Should `ArrowUp` and `ArrowDown` skip values that `min`/`max` rule out?                             | No. A segment cannot know the bound until the other segments are filled.                                                                                                            |
