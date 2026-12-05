# Combobox

Status: Built (2026-12-03) · Tier 1.0 · Phase 4 · v0: new

## Purpose

A text field with suggestions. The user types in the field itself and
picks from a list that narrows as they type. With `freeText`, what they
typed can also be the value.

Use something else when:

| Need                                                                             | Use                                         |
| -------------------------------------------------------------------------------- | ------------------------------------------- |
| Picking from a list without typing in the field                                  | `Select` (with `searchable` for long lists) |
| Picking several                                                                  | `MultiSelect`                               |
| Free text with no suggestions                                                    | `TextInput`                                 |
| Searching a page or a table, where the text is the query and nothing is "chosen" | `SearchInput`                               |
| A list of commands                                                               | `Menu`, `CommandPalette`                    |

## Anatomy

`Combobox` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts (root,
`field.label`, `field.marker`, `field.description`, `field.error`) plus:

| Part         | `data-ui`               | Element          | Notes                                                                                                                                                                       |
| ------------ | ----------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Root         | `combobox`              | `<div>`          | The field wrapper. Takes `class`.                                                                                                                                           |
| Control      | `combobox.control`      | `<div>`          | The box. Holds the next four parts.                                                                                                                                         |
| Leading      | `combobox.leading`      | wrapper          | The `icon` or `leading` content.                                                                                                                                            |
| Input        | `combobox.input`        | `<input>`        | The target element. Holds the text.                                                                                                                                         |
| Clear        | `combobox.clear`        | `<button>`       | Only when clearable and the field has text or a value.                                                                                                                      |
| Chevron      | `combobox.chevron`      | `<button>`       | Opens and closes the full list.                                                                                                                                             |
| Popup        | `combobox.popup`        | `<div>`          | Top layer. One element in both presentations: shown anchored, or as a bottom sheet with the sheet's chrome added (see [Small screens and touch](#small-screens-and-touch)). |
| Search box   | `combobox.search-box`   | `<div>`          | Sheet presentation only: the box of the sheet's text field.                                                                                                                 |
| Search       | `combobox.search`       | `<input>`        | Sheet presentation only: the text field inside the sheet.                                                                                                                   |
| Search clear | `combobox.search-clear` | `<button>`       | Sheet presentation only, when the field can be cleared and has text or a value.                                                                                             |
| Listbox      | `combobox.listbox`      | `<div>`          | The scrolling list.                                                                                                                                                         |
| Group        | `combobox.group`        | `<div>`          | One per option group.                                                                                                                                                       |
| Group label  | `combobox.group-label`  | `<div>`          |                                                                                                                                                                             |
| Option       | `combobox.option`       | `<div>`          |                                                                                                                                                                             |
| Option check | `combobox.option-check` | icon             | Marks the option that is the current value.                                                                                                                                 |
| Loading      | `combobox.loading`      | `<div>`          | The loading row, while `loading`. Not an option.                                                                                                                            |
| Empty        | `combobox.empty`        | `<div>`          | Shown when nothing matches.                                                                                                                                                 |
| Footer       | `combobox.footer`       | `<div>`          | Only when the `footer` snippet is given.                                                                                                                                    |
| Form input   | —                       | `<input hidden>` | Only when `name` is given.                                                                                                                                                  |

## API

### Types

`OptionValue`, `OptionItem` and `OptionGroup` come from the
[option contract](../../conventions.md#9-the-option-contract). `Combobox`
is generic over the value type `V` and the option type `O`.

```ts
type ComboboxCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "select"
  | "swipe";

/** Why the text in the field changed. */
type ComboboxQueryReason = "input" | "select" | "clear" | "restore";
```

### Props

Rest props go to the `<input>`. The props type extends
`HTMLInputAttributes`; `size` is redefined as our `Size`, and `value`,
`type` and `list` are not passed through.

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `placeholder`, `icon`, `leading`, `class`, `classes`,
`ref`.

**From the overlay contract**, with these defaults: `open` (bindable,
`false`), `placement` (`"bottom-start"`), `offset`, `flip`, `shift`,
`viewportPadding`, `matchAnchorWidth` (`true`), `presentation` (`"auto"`),
`closeOnEscape`, `closeOnOutsidePress`, `closeOnFocusOut` (`true`),
`keepMounted`.

**Its own:**

| Prop           | Type                                               | Default       | Notes                                                                                              |
| -------------- | -------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------------------- |
| `options`      | `readonly (V \| O \| OptionGroup<V \| O>)[]`       | required      | Option contract.                                                                                   |
| `value`        | `V \| null`                                        | `null`        | Bindable. The settled choice: the chosen option's value, or with `freeText` the committed text.    |
| `defaultValue` | `V \| null`                                        | initial value | Reset target.                                                                                      |
| `query`        | `string`                                           | `""`          | Bindable. The text in the field, live, as it is typed.                                             |
| `freeText`     | `boolean`                                          | `false`       | The typed text may be the value when it matches no option. Requires string values.                 |
| `clearable`    | `boolean`                                          | `!required`   | Whether the user can go back to no value.                                                          |
| `filter`       | `((option: O, query: string) => boolean) \| false` | built in      | How typed text narrows the list. `false` turns local filtering off, for options fetched per query. |
| `loading`      | `boolean`                                          | `false`       | Options are being fetched: the popup shows a loading row.                                          |

### Snippets

All optional. Each works inline or as an attribute.

| Snippet   | Argument                                        | Replaces                                                                  |
| --------- | ----------------------------------------------- | ------------------------------------------------------------------------- |
| `option`  | `{ option, selected, active, disabled, query }` | The content of one option row. The row, its role and its check mark stay. |
| `empty`   | `{ query }`                                     | The message when nothing matches.                                         |
| `footer`  | `{ query, close }`                              | A fixed area under the list, for example a "Create …" action.             |
| `leading` | —                                               | Content before the text in the box (field contract).                      |

There is no `selection` snippet: the selection is shown as text in an
input.

### Callbacks

| Callback        | Arguments                                  | Notes                                                                           |
| --------------- | ------------------------------------------ | ------------------------------------------------------------------------------- |
| `onvaluechange` | `(value, { option })`                      | `option` is `null` when cleared and when free text was committed.               |
| `onvaluecommit` | `(value, { option })`                      | Fires together with the change: `value` only ever changes at a commit.          |
| `onopenchange`  | `(open, { reason: ComboboxCloseReason })`  |                                                                                 |
| `onquerychange` | `(query, { reason: ComboboxQueryReason })` | `input` for typing and pasting. Fetch on `input` only when `filter` is `false`. |

### Exported methods

| Method    | Notes              |
| --------- | ------------------ |
| `focus()` | Focuses the input. |

## Behavior

### Two pieces of state

- `query` is the text in the field. It changes with every keystroke.
- `value` is the settled choice. It changes only at a **commit**: an
  option is chosen, the field is cleared, or (with `freeText`) typed text
  is accepted.

While the user is typing, `value` still holds the previous choice. A
consumer that wants the live text reads `query`; one that wants the
decision reads `value`.

When `value` is set, by the user or from outside, the field shows the
matching option's label (`query` is set to it). A `value` with no matching
option shows an empty field without `freeText`, and shows the value itself
with `freeText`; the value is left untouched either way.

### The popup

- Opens when the user types, on the keys listed below, when the chevron is
  pressed, and when the field is pressed with a pointer. Moving into the
  field with `Tab` does not open it.
- **Filtering applies to text typed since the popup opened.** Opening with
  an arrow key, the chevron or a pointer shows the full list with the
  current value's option active, even though the field holds its label.
  Once the user types, the list narrows.
- Size, scrolling, groups, row content, `loading` and hovering behave as on
  [`Select`](./select.md#the-popup).
- The parts of a label that match the typed text are marked
  ([collection engine](../engines/collection.md#filtering)).
- **The active row.** Without `freeText`, the first enabled match becomes
  active after every keystroke, so `Enter` picks the best match. With
  `freeText`, no row is active until the user arrows into the list, so
  `Enter` accepts the text as typed. In both modes an empty field has no
  active row until the user arrows into the list, so `Enter` on an empty
  field settles it as empty and never picks the first option.
- Choosing a row sets `value`, puts the option's label in the field,
  closes the popup and keeps focus in the field with the cursor at the
  end.
- With nothing to list: without `freeText` the `empty` message is shown
  ("No matches"); with `freeText` the popup closes, because there is
  nothing to suggest.
- With `filter={false}` the list is not narrowed locally. The consumer
  listens to `onquerychange`, fetches on reason `input`, and passes new
  `options`, setting `loading` meanwhile.

### Leaving the field

When focus leaves the field, or `Enter` is pressed with no active row, the
text is settled:

| The field holds                                                                | Without `freeText`                                                                  | With `freeText`                      |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- | ------------------------------------ |
| The label of the current value's option                                        | Nothing changes.                                                                    | Nothing changes.                     |
| Text equal to exactly one enabled option's label, ignoring case and diacritics | That option is chosen.                                                              | That option is chosen.               |
| Nothing                                                                        | `value` becomes `null` if `clearable`; otherwise the previous label is restored.    | The same.                            |
| Anything else                                                                  | The text is restored to the current value's label, or emptied if there is no value. | The text becomes the value, trimmed. |

- Leaving the field never chooses the row that merely happens to be
  highlighted. Only `Enter` and a press on a row choose.
- Restoring reports `onquerychange` with reason `restore`, and is
  announced (see Accessibility).
- Moving focus into the popup's `footer` is not leaving the field: the
  text is settled when focus leaves the control as a whole.

### Clearing

When `clearable` and the field has text or a value, a clear button appears
before the chevron. It empties the field, sets `value` to `null`, and
keeps focus in the field. By keyboard, clearing is deleting the text and
leaving the field or pressing `Enter`.

### States

- `disabled`: cannot be focused or opened; not submitted.
- `readonly`: can be focused and its text selected; cannot be edited,
  opened or cleared; is submitted.
- `invalid`: the box takes the invalid style; the error text is linked.
- Floating label: floated while the field is focused, open, or holds text.
  The `placeholder` shows only while floated.

### Small screens and touch

On a compact viewport the popup is a bottom sheet, and typing moves into
it ([presentation](../engines/presentation.md#choosing-a-presentation)):

- Pressing the field opens the sheet. The field in the page does not take
  text input while the sheet presentation is in effect, so the on-screen
  keyboard never covers the suggestions.
- With a keyboard (a narrow or zoomed desktop window is a compact viewport
  too), the page field is still a tab stop. `Enter`, `ArrowDown`,
  `Alt+ArrowDown` or a printable character opens the sheet; a printable
  character is passed on and becomes the first character typed in the
  sheet's input. Nothing typed is lost.
- The popup is the same element in both presentations, so its content is
  never moved or remounted. As a sheet it gains the
  [`Sheet`](./sheet.md)'s chrome: backdrop, handle, heading and close
  button are the sheet's parts, named `sheet.*`, styled by the shared
  `sheet` recipe and present only in this presentation. `Combobox` adds
  only its own text field (`search`).
- The sheet has the field's `label` as its heading, then a text input
  (focused, with the current text selected), then the list. The input
  stays fixed at the top and the sheet stays above the keyboard.
- Rows are at least 44 px tall.
- Choosing a row commits and closes. With `freeText`, the keyboard's
  enter key commits the typed text and closes.
- Closing with the close button, the backdrop or a swipe settles the text
  by the [leaving-the-field](#leaving-the-field) rules.
- When `clearable`, the sheet's input has a clear button.

## Keyboard

Follows the ARIA "editable combobox with list autocomplete" pattern.
Focus stays in the input; the active row is an active descendant.

**Popup closed**

| Key                                                | Action                                                                                                                          |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Printable characters, `Backspace`, `Delete`, paste | Edits the text and opens the popup with the narrowed list.                                                                      |
| `ArrowDown`, `Alt+ArrowDown`                       | Opens the full list; the current value's option is active, else the first.                                                      |
| `ArrowUp`                                          | Opens the full list with the last option active.                                                                                |
| `Enter`                                            | Settles the text as when [leaving the field](#leaving-the-field). The key is not consumed, so a surrounding form still submits. |
| `Escape`                                           | Not handled; it reaches whatever contains the field.                                                                            |
| `ArrowLeft`, `ArrowRight`, `Home`, `End`           | Move the text cursor.                                                                                                           |

On a compact viewport the keys that open the popup open the sheet instead,
and so does a printable character (see
[Small screens and touch](#small-screens-and-touch)).

**Popup open**

| Key                                         | Action                                                                                                                           |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Printable characters, `Backspace`, `Delete` | Edits the text; the list narrows.                                                                                                |
| `ArrowDown`, `ArrowUp`                      | Next or previous enabled option. Stops at the ends. With no active row, `ArrowDown` goes to the first and `ArrowUp` to the last. |
| `PageDown`, `PageUp`                        | Ten options down or up.                                                                                                          |
| `Enter`                                     | Chooses the active option and closes. With no active row, settles the text and closes. The key is consumed.                      |
| `Alt+ArrowUp`                               | Closes. Nothing is chosen.                                                                                                       |
| `Escape`                                    | Closes. The text stays as typed.                                                                                                 |
| `Tab`, `Shift+Tab`                          | Closes, settles the text, and moves focus on. With a `footer`, see below.                                                        |
| `ArrowLeft`, `ArrowRight`, `Home`, `End`    | Move the text cursor and clear the active row, so a screen reader reads the characters and not the option.                       |

**Popup open with a `footer`**

| Key         | Action                                                                                                                                                                 |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Tab`       | From the field: moves into the footer. The popup stays open and the text is not settled. From the footer's last element: closes, settles the text, and moves focus on. |
| `Shift+Tab` | From the footer's first element: back to the field. From the field: as without a footer.                                                                               |

**Sheet presentation** (focus is in the sheet's input)

The keys of the open popup, except that `Tab` and `Shift+Tab` cycle through
what the sheet holds (the input, a footer, the close button) and never close it, and `Escape` closes the sheet and settles the
text.

There is no typeahead: typing is the filter.

## Accessibility

- The input has `role="combobox"`, `aria-autocomplete="list"`,
  `aria-expanded`, `aria-controls` pointing at the listbox while open, and
  `aria-activedescendant` pointing at the active option when there is one.
- The list has `role="listbox"`, named by the field label. Rows have
  `role="option"`; the row that is the current value has
  `aria-selected="true"`; disabled rows have `aria-disabled`. Groups have
  `role="group"` and are named by their label.
- The input is named by the field label and described by the error and
  description. `aria-required`, `aria-invalid` and `aria-readonly` reflect
  the state.
- The chevron button has a name from config, `aria-expanded` and
  `aria-controls`. The clear button has a name from config. Neither is a
  tab stop: opening is `ArrowDown` or typing, clearing is deleting the
  text. Both stay reachable by pointer, touch and screen-reader
  navigation, and the input carries `aria-keyshortcuts="Alt+ArrowDown"`.
  See [Decisions](#decisions) for why the chevron is not a tab stop.
- The number of matches is announced politely as the list narrows, and
  "No matches" when it becomes empty.
- When the text is restored on leaving the field, that is announced
  politely with the field's label and the restored value
  (`labels.combobox.restored`): the user typed something and it was not
  kept, and they have already moved on.
- Announcements go through the [announcer](../engines/announcer.md).
- With a `footer`, `Tab` enters the footer instead of closing. This
  deviates from the pattern's `Tab` row, so that a "Create …" action in
  the footer is reachable by keyboard.
- The browser's own autocomplete list is switched off on the input
  (`autocomplete="off"`), since it would cover the popup. `spellcheck` and
  `autocapitalize` are off by default. All three can be set through rest
  props.
- In the sheet presentation the popup is a modal dialog, named by the
  field label, and its input carries the combobox role and wiring and is
  labelled by the field label (`aria-labelledby`).
- On a compact viewport the page field keeps `role="combobox"`, with
  `aria-haspopup="dialog"` and `aria-expanded`, and is not announced as
  read-only: it opens the sheet as soon as the user types or presses
  `Enter` or `ArrowDown`.

## Forms

- With a `name`, a hidden input carries `String(value)`; no value submits
  an empty string. The visible input has no `name`: it holds a label, not
  the value.
- Text that has not been committed is not submitted. A submit triggered by
  `Enter` in the field settles the text first.
- `disabled` removes it from the submission; `readonly` does not.
- A form reset returns it to `defaultValue`, or to the value it had when
  it mounted, and sets the text to match.
- `required` sets `aria-required` and the marker. No browser bubble is
  shown.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: `data-field` and the other
[field attributes](../engines/field.md#attributes). On the popup:
`data-state`, `data-placement`, `data-presentation`. On options:
`data-active` plus the ARIA states.

**Recipe** (`recipes.combobox`): `base`; `sizes.sm` / `md` / `lg`; and one
entry per part under `parts` (`control`, `leading`, `input`, `clear`,
`chevron`, `popup`, `searchBox`, `search`, `searchClear`, `listbox`, `group`, `groupLabel`,
`option`, `optionCheck`, `loading`, `empty`, `footer`).

Shared recipes: `field`; `control` for the box, so it matches `TextInput`
and `Select` exactly; `popup` and `sheet` for the popup; `item` for rows.

**Component tokens**: `--ui-combobox-popup-max-height`,
`--ui-combobox-popup-max-width`.

## Configuration

- `defaults.Combobox` — default props.
- Labels: `labels.combobox.open` ("Show suggestions"), `clear` ("Clear"),
  `empty` ("No options"), `noMatches` ("No matches"), `loading` ("Loading…"), `matches`
  (`(count) => "12 results"`, the announced count), `restored`
  (`(label, value) => "Country: restored to Denmark"`; with no value,
  "Country: cleared").
- Icons: `chevronDown`, `check`, `close`, `spinner`.

## Usage sketches

```svelte
<!-- Pick a record by typing: the value is the id -->
<Combobox
  label="Customer"
  options={toOptions(customers, { value: "id", label: "name" })}
  bind:value={customerId}
  name="customerId"
/>

<!-- Suggestions for a text field: the value is the text -->
<Combobox label="City" options={knownCities} bind:value={city} freeText />

<!-- Options fetched per query -->
<Combobox
  label="Product"
  options={results}
  bind:value={productId}
  filter={false}
  loading={searching}
  onquerychange={(query, { reason }) => reason === "input" && search(query)}
/>

<!-- A "create" action, inline snippet -->
<Combobox label="Tag" options={tags} bind:value={tagId}>
  {#snippet footer({ query, close })}
    <Button variant="ghost" icon={PlusIcon} onclick={() => createTag(query).then(close)}>
      Create "{query}"
    </Button>
  {/snippet}
</Combobox>
```

## Decisions

- **`query` is the live text, `value` is the decision.** Folding them
  into one prop would make `value` flicker through every prefix the user
  types, and every consumer would have to tell "typing" from "chosen".
- **`value` changes only at a commit**, so `onvaluechange` and
  `onvaluecommit` fire together. The in-between state exists, but it lives
  in `query`.
- **`freeText`** is new vocabulary. It names the feature it turns on, as
  `clearable` and `searchable` do. It is meant for options whose value is
  their label; with it, `value` may be any string.
- **Without `freeText`, unmatched text is restored on leaving**, not kept
  and flagged. A field that shows text the form will not submit is a trap;
  restoring makes the field always show what `value` holds.
- **An exact label match is accepted on leaving.** Typing "denmark" and
  tabbing on should not throw the entry away because the user did not
  press `Enter`.
- **`Tab` does not choose the highlighted row.** This differs from
  `Select`. There the user moved the highlight on purpose; here it moves by
  itself with every keystroke, so committing it on the way out would choose
  things the user never looked at.
- **No automatic highlight with `freeText`**, the exception the
  [collection engine](../engines/collection.md#filtering) records for this
  component, because `Enter` must be able to mean "use what I typed".
- **Arrow keys stop at the ends**, as the collection engine sets for
  listbox popups, although the ARIA pattern allows wrapping through the
  input.
- **`Escape` only closes.** It does not clear the text, and with the popup
  closed it is not handled at all, so a combobox inside a dialog does not
  swallow the dialog's `Escape` or wipe the field.
- **The chevron is always there.** It tells a combobox from a plain text
  field and gives pointer users the full list.
- **The chevron is not a tab stop.** A deviation from the
  [field engine's](../engines/field.md#box-controls) rule that a built-in
  button which opens a popup is one. In an editable combobox the popup
  opens by typing, which is what a keyboard user does anyway, and the ARIA
  pattern keeps the button out of the tab sequence so that `Tab` leaves
  the field in one step.
- **`Tab` enters a footer instead of closing**, as on
  [`Select`](./select.md#decisions): otherwise a "Create …" action there
  could not be reached by keyboard.
- **A restore is announced.** Throwing away what the user typed without
  telling them fails screen-reader users, who cannot see the field change
  back.
- **No `trailing` content.** As on `Select`, the end of the box belongs to
  the clear button and the chevron.
- **`onquerychange` carries a reason**, so server-side search can ignore
  the text changes the component makes itself.
- **In a sheet, typing happens in the sheet** (presentation engine). A
  field at the bottom of a phone screen with suggestions hidden under the
  keyboard does not work.

Corrections made while building (D30):

- **The sheet's text field is `combobox.search`**, in a box
  `combobox.search-box` with a clear button `combobox.search-clear`, and
  not `sheet-input`. It is the search field every chooser's popup has, so
  the parts and the recipe entries (`searchBox`, `search`) are the same as
  on `Select`.
- **The clear button in the sheet is no tab stop**, as the one in the box
  is not. It does what the box's does, and the sheet stays open with focus
  in its field.
- **A press opens the list when it began on the field.** A click that a
  label passes on moves focus and opens nothing, and neither does a press
  that ends on the field after it began elsewhere.
- **The box counts as inside the list's layer.** The chevron, the clear
  button and the leading content stand beside the input, which is the
  trigger; a press on them is not an outside press. The layers engine has
  a `box` for this.
- **Opening by typing reports the reason `trigger`**, like every other
  way the user opens it.
- **The text is settled when the control as a whole is left**: focus goes
  to something outside the box and the popup, or the list closes for an
  outside press or for focus that left. `Escape`, the chevron and what a
  footer is handed (`close`) close the list and leave the text as typed
  while the popup stands beside the box.
- **A sheet settles the text however it closes**, `Escape` included:
  when it is gone the user is back on a field that takes no text.
- **Focus that only went away is not leaving.** Safari gives a button
  that is pressed no focus, and a window that loses focus takes it from
  the field; neither settles anything.
- **`Enter` with no active row closes with the reason `select`.**
- **`Enter` with the list closed settles before the form reads its
  values.** The key is not used up, and the value is in the page by the
  time the form submits.
- **With `freeText` the list goes away and comes back.** It closes, with
  nothing reported to `onopenchange`, when it has nothing to list, and
  opens again when typing gives it something. It stays while options are
  loading, and it never closes as a sheet. No empty message is shown with
  `freeText`.
- **`labels.combobox.empty`** ("No options") is what the list says when
  it has no options at all and nothing was typed. `matches(0)` says "No
  matches".
- **The text follows the value only while the user has typed nothing.** A
  value set from outside, or an option that arrives for a value that had
  none, sets the text when the field is not being edited. An option that
  goes away (options that come per query) takes nothing out of the field.
- **Text typed before the page is alive is kept**, and settled like any
  other when the field is left.
- **Marking, and the `query` an `option` or `empty` snippet is given, go
  by what the list is narrowed by**: the text typed since it opened, and
  not the label the field holds.
- **On a compact viewport the page field has `inputmode="none"`**, so no
  on-screen keyboard comes up for it, and what is typed or pasted into it
  goes on to the sheet's field through `beforeinput`.
- **Opening the sheet by a press selects the text in its field**; opening
  it by typing puts the cursor after what was typed.
- **No key handling for `Tab`.** The popup is written after the box, so
  `Tab` reaches a footer by itself, and leaving the control closes the
  list and settles the text.

## Acceptance checklist

- [x] Renders label, box, description and error per the field contract;
      the `id` lands on the input.
- [x] `value` set from outside shows the option's label; an unmatched
      value is kept and shows an empty field (the value itself with
      `freeText`).
- [x] Typing opens the popup and narrows the list; opening by arrow,
      chevron or pointer shows the full list with the current option
      active.
- [x] Without `freeText` the first match is active after each keystroke;
      with it no row is active until arrowed to.
- [x] Every row of every key table behaves as written; `Enter` with the
      popup closed still submits a surrounding form.
- [x] With a `footer`, every control in it is reachable and operable by
      keyboard, and the text is not settled while focus is in the footer.
- [x] Moving the text cursor clears the active row.
- [x] A restore on leaving the field is announced with the field's label.
- [x] Compact viewport with a keyboard, at 320 CSS px wide: a printable
      character on the page field opens the sheet and appears in its
      input; choosing, clearing and closing work; focus returns to the
      page field.
- [x] Every cell of the leaving-the-field table behaves as written, for
      `Tab`, an outside press and `Enter` with no active row.
- [x] `value` never changes while typing; `onvaluechange` and
      `onvaluecommit` fire together, for user commits only.
- [x] `onquerychange` reports `input`, `select`, `clear` and `restore`
      correctly.
- [x] Clearing: button, and empty text plus leave; absent when not
      clearable and when read-only.
- [x] `filter={false}` leaves the list alone; `loading` shows the loading
      row.
- [x] `freeText` with no matches closes the popup; without it the empty
      message shows.
- [x] `Escape` with the popup closed reaches a surrounding `Dialog`.
- [x] Hidden input submits the value; uncommitted text is not submitted;
      form reset restores value and text.
- [x] ARIA wiring matches the Accessibility section, checked with a screen
      reader in each supported browser; match counts are announced.
      The wiring and the announced counts are tested. Heard on GitHub's
      runners on 2026-12-05, under VoiceOver with WebKit and NVDA with
      Chromium and with Firefox: the field as a combo box with its label,
      value, state and description; "20 results" as the list opens for a
      letter; each option with its place ("Brazil, 2 of 20"); the chosen value
      after `Enter`.
- [ ] Compact viewport: pressing the field opens a sheet with its own
      focused input above the list; the list stays visible above the
      on-screen keyboard; closing settles the text.
      Tested except for the on-screen keyboard, which no browser here has: that is looked at on a phone.
- [ ] The browser's autocomplete list does not appear.
      `autocomplete="off"` is asserted; no test browser offers a list to see.
- [x] Same height as `TextInput` and `Select` at each size; floating label
      works; light and dark; both densities.
- [x] Smooth with 500 options.

## Open questions

| #   | Question                                                                                   | Leaning                                                                                                                          |
| --- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| CX1 | Should the popup also open when the field receives keyboard focus?                         | No. A list that opens while tabbing through a form gets in the way. Default props can't change it; add a prop only if asked for. |
| CX2 | Inline completion (the rest of the first match appears selected in the field as you type)? | Not in 1.0. It fights with mobile keyboards and input methods.                                                                   |
| CX3 | A built-in "Create …" row for values that do not exist yet?                                | Not in 1.0. The `footer` snippet covers it, and `freeText` covers plain text.                                                    |
| CX4 | Should pressing the field with a pointer open the list, or only typing and the chevron?    | Open it. It matches `Select`, and on compact viewports the press has to open the sheet anyway.                                   |
