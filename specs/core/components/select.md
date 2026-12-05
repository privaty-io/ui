# Select

Status: Built (2026-12-03) · Tier 1.0 ·
Phase 4 · v0: `Select` (a native `<select>`), rebuilt as a custom control

## Purpose

Choose one option from a list that opens on demand. The list is the
library's own popup on every device (D4): an anchored panel on larger
screens, a bottom sheet on compact ones.

Use something else when:

| Need                                                | Use                                |
| --------------------------------------------------- | ---------------------------------- |
| Choosing several options                            | `MultiSelect`                      |
| Typing to find or enter a value in the field itself | `Combobox`                         |
| Two to five options that fit on screen              | `RadioGroup` or `SegmentedControl` |
| Picking an action, not a value                      | `Menu`                             |

## Anatomy

`Select` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts (root,
`field.label`, `field.marker`, `field.description`, `field.error`) plus:

| Part         | `data-ui`             | Element                         | Notes                                                                                                                                                                                                         |
| ------------ | --------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Root         | `select`              | `<div>`                         | The field wrapper. Takes `class`.                                                                                                                                                                             |
| Control      | `select.control`      | `<div>`                         | The box: border, background, focus ring. Holds the next five parts.                                                                                                                                           |
| Trigger      | `select.trigger`      | `<div>`, `<button>` with search | Fills the box. The target element. Holds leading and value.                                                                                                                                                   |
| Leading      | `select.leading`      | wrapper                         | The `icon` or `leading` content.                                                                                                                                                                              |
| Value        | `select.value`        | `<span>`                        | The selected option's label, or the placeholder.                                                                                                                                                              |
| Clear        | `select.clear`        | `<button>`                      | Only when clearable and a value is set. Beside the trigger, not inside it.                                                                                                                                    |
| Chevron      | `select.chevron`      | icon                            | Decorative.                                                                                                                                                                                                   |
| Popup        | `select.popup`        | `<div>`                         | Beside the box it is the surface in the top layer. As a bottom sheet the surface is the `sheet`, and this is a plain container in the sheet's body (see [Small screens and touch](#small-screens-and-touch)). |
| Search box   | `select.search-box`   | `<div>`                         | Only when `searchable`. The box around the search field, above the list.                                                                                                                                      |
| Search       | `select.search`       | `<input>`                       | Only when `searchable`.                                                                                                                                                                                       |
| Search clear | `select.search-clear` | `<button>`                      | Only while the search field holds text.                                                                                                                                                                       |
| Listbox      | `select.listbox`      | `<div>`                         | The list. It scrolls beside the box; in a sheet the sheet's body does.                                                                                                                                        |
| Group        | `select.group`        | `<div>`                         | One per option group.                                                                                                                                                                                         |
| Group label  | `select.group-label`  | `<div>`                         |                                                                                                                                                                                                               |
| Option       | `select.option`       | `<div>`                         |                                                                                                                                                                                                               |
| Option check | `select.option-check` | icon                            | Marks the selected option.                                                                                                                                                                                    |
| Loading      | `select.loading`      | `<div>`                         | The loading row, while `loading`. Not an option, and outside the listbox.                                                                                                                                     |
| Empty        | `select.empty`        | `<div>`                         | Shown when there is nothing to list. Outside the listbox.                                                                                                                                                     |
| Footer       | `select.footer`       | `<div>`                         | Only when the `footer` snippet is given.                                                                                                                                                                      |
| Clear action | `select.clear-action` | `<button>`                      | Sheet presentation only, when clearable and a value is set.                                                                                                                                                   |
| Form input   | —                     | `<input hidden>`                | Only when `name` is given.                                                                                                                                                                                    |

## API

### Types

`OptionValue`, `OptionItem` and `OptionGroup` come from the
[option contract](../../conventions.md#9-the-option-contract). `Select` is
generic over the value type `V` and the option type `O`.

```ts
type SelectCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "select"
  | "swipe";
```

### Props

Rest props go to the trigger: a `<div>` with the combobox role, or a
`<button>` when `searchable`. They are the attributes any element takes;
`role` is the component's own.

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

| Prop           | Type                                               | Default       | Notes                                                                                           |
| -------------- | -------------------------------------------------- | ------------- | ----------------------------------------------------------------------------------------------- |
| `options`      | `readonly (V \| O \| OptionGroup<V \| O>)[]`       | required      | Option contract.                                                                                |
| `value`        | `V \| null`                                        | `null`        | Bindable. `null` is "nothing selected".                                                         |
| `defaultValue` | `V \| null`                                        | initial value | Reset target.                                                                                   |
| `clearable`    | `boolean`                                          | `!required`   | Whether the user can go back to nothing selected.                                               |
| `searchable`   | `boolean`                                          | `false`       | Adds a search field at the top of the popup.                                                    |
| `query`        | `string`                                           | `""`          | Bindable. The search text. Cleared when the popup closes.                                       |
| `filter`       | `((option: O, query: string) => boolean) \| false` | built in      | How `query` narrows the list. `false` turns local filtering off, for options fetched per query. |
| `loading`      | `boolean`                                          | `false`       | Options are being fetched: the popup shows a loading row.                                       |
| `form`         | `string \| null`                                   | —             | The id of the form the hidden input belongs to, when the select stands outside that form.       |

### Snippets

All optional. Each works inline or as an attribute.

| Snippet     | Argument                                        | Replaces                                                                         |
| ----------- | ----------------------------------------------- | -------------------------------------------------------------------------------- |
| `option`    | `{ option, selected, active, disabled, query }` | The content of one option row. The row itself, its role and its check mark stay. |
| `selection` | `{ option }`                                    | What the trigger shows for the selected option.                                  |
| `empty`     | `{ query }`                                     | The message when there are no options or no matches.                             |
| `footer`    | `{ close }`                                     | A fixed area under the list, for example a "Create new" action.                  |
| `leading`   | —                                               | Content before the value in the trigger (field contract).                        |

Most selects need none of these: an option's `icon` and `description` are
rendered by default.

### Callbacks

| Callback        | Arguments                               | Notes                                                             |
| --------------- | --------------------------------------- | ----------------------------------------------------------------- |
| `onvaluechange` | `(value, { option })`                   | `option` is `null` when cleared.                                  |
| `onvaluecommit` | `(value, { option })`                   | Fires together with the change; a select has no in-between state. |
| `onopenchange`  | `(open, { reason: SelectCloseReason })` |                                                                   |
| `onquerychange` | `(query, {})`                           | Use it to fetch options when `filter` is `false`.                 |

### Exported methods

| Method    | Notes                |
| --------- | -------------------- |
| `focus()` | Focuses the trigger. |

## Behavior

### The trigger

- Shows the selected option's label, with its icon if it has one. With
  nothing selected it shows the `placeholder`, styled as a placeholder.
- A long label is cut off with an ellipsis; the full text is available as a
  tooltip.
- When `clearable` and a value is set, a clear button appears before the
  chevron. It sets the value to `null` and keeps focus on the trigger.
- If `value` matches none of the options, the trigger shows its empty
  state and the value is left untouched (the options may still be loading).

### The popup

- Opens on click or tap of the trigger and on the keys listed below.
- At least as wide as the trigger, wider if an option needs it, up to a
  maximum; never wider than the viewport.
- Shows about eight rows before it scrolls. The selected option is scrolled
  into view when the popup opens.
- Each row shows the option's icon, label and description, and a check mark
  when selected. Grouped options appear under their group's label.
- One row is always _active_ (the keyboard highlight): the selected option
  when the popup opens, otherwise the first enabled one. Hovering a row
  makes it active.
- Choosing a row sets the value, closes the popup and returns focus to the
  trigger. Choosing the already selected row just closes.
- Disabled options are visible, dimmed, and cannot be chosen.
- When `options` changes while open, the active row is kept if it still
  exists; otherwise the first enabled row becomes active.
- While `loading`, a loading row is shown after any options already
  present.
- With nothing to list, the `empty` message is shown: "No options", or "No
  matches" while searching.

### Searching

With `searchable`:

- A search field sits above the list and has focus while the popup is open.
- Typing narrows the list. The built-in filter keeps an option when every
  word of the query occurs somewhere in its label or keywords, ignoring
  case and accents
  ([collection engine](../engines/collection.md#filtering)). Groups with
  no matching options disappear.
- The parts of a label that matched are marked.
- The first match becomes active.
- The query is cleared when the popup closes.
- With `filter={false}` the list is not narrowed locally: the consumer
  listens to `onquerychange`, fetches, and passes new `options`, setting
  `loading` meanwhile.

Without `searchable`, typing on the trigger or in the open list still jumps
to the option that starts with the typed characters (typeahead).

### States

- `disabled`: cannot be focused or opened; not submitted.
- `readonly`: can be focused; does not open and cannot be cleared; is
  submitted.
- `invalid`: the box takes the invalid style; the error text is linked.
- **Floating label**: the label rests in the value's place while the
  select is empty, closed and not focused, and is floated while it has
  focus, is open or holds a value. The `placeholder` shows only while the
  label is floated
  ([field engine](../engines/field.md#floating-labels)).

### Small screens and touch

On a compact viewport the popup is a bottom sheet
([overlay contract](../../conventions.md#10-the-overlay-contract)):

- The popup is the same element in both presentations, so its content is
  never moved or remounted. As a sheet it gains the
  [`Sheet`](./sheet.md)'s chrome: backdrop, handle, heading and close
  button are the sheet's parts, named `sheet.*`, styled by the shared
  `sheet` recipe and present only in this presentation
  ([presentation](../engines/presentation.md#what-changes-in-the-sheet-presentation)).
  `Select` has no parts of its own for them.
- The field's `label` is the sheet's heading.
- Focus moves into the sheet, because the trigger behind it is inert: to
  the search field when `searchable`, otherwise to the list. It returns to
  the trigger when the sheet closes
  ([focus scope](../engines/focus-scope.md#initial-focus)).
- Rows are at least 44 px tall.
- The search field, when present, is fixed at the top of the sheet and the
  sheet stays above the on-screen keyboard. Without `searchable`, opening
  the sheet does not raise the keyboard.
- When `clearable` and a value is set, the sheet offers a clear action
  under the list, in addition to the clear button in the trigger. Its text
  is `labels.select.clearAction`.
- Tapping the backdrop, the close button, or swiping down closes without
  changing the value.

## Keyboard

Follows the ARIA "select-only combobox" pattern.

**Trigger focused, popup closed**

| Key                                            | Action                                            |
| ---------------------------------------------- | ------------------------------------------------- |
| `Enter`, `Space`, `ArrowDown`, `Alt+ArrowDown` | Opens; the selected option is active.             |
| `ArrowUp`, `Home`                              | Opens with the first option active.               |
| `End`                                          | Opens with the last option active.                |
| Printable characters                           | Opens and makes the first matching option active. |
| `Backspace`, `Delete`                          | Clears the value, when `clearable`.               |

**Popup open** (focus stays on the trigger; the active row is highlighted)

| Key                    | Action                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------- |
| `ArrowDown`, `ArrowUp` | Next or previous enabled option. Stops at the ends.                                   |
| `Home`, `End`          | First or last enabled option.                                                         |
| `PageDown`, `PageUp`   | Ten options down or up.                                                               |
| Printable characters   | Typeahead: first option starting with what was typed. Repeating one character cycles. |
| `Enter`, `Space`       | Chooses the active option and closes.                                                 |
| `Alt+ArrowUp`          | Chooses the active option and closes.                                                 |
| `Tab`, `Shift+Tab`     | Chooses the active option, closes, and moves focus on. With a `footer`, see below.    |
| `Escape`               | Closes without changing the value.                                                    |

**Popup open with `searchable`** (focus is in the search field)

Same as above, except that:

- printable characters and `Space` type into the search field, and `Home`
  and `End` move the text cursor;
- `Escape` clears a non-empty query first and closes on the second press;
- `Tab` and `Shift+Tab` choose the active option only if the user moved
  the highlight with the arrow keys. A row that became active only because
  typing narrowed the list is not chosen: the popup closes without
  changing the value.

**Popup open with a `footer`**

| Key         | Action                                                                                                                                                                  |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Tab`       | From the trigger or the search field: moves into the footer, without choosing and without closing. From the footer's last element: closes the popup and moves focus on. |
| `Shift+Tab` | From the footer's first element: back to the trigger or the search field. From the trigger or search field: as without a footer.                                        |

**Sheet presentation** (focus is inside the sheet: in the search field, or
on the list)

| Key                                                         | Action                                                                                                                         |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `ArrowDown`, `ArrowUp`, `Home`, `End`, `PageDown`, `PageUp` | As in the open popup. With `searchable`, `Home` and `End` move the text cursor.                                                |
| Printable characters                                        | Typeahead, or typing into the search field.                                                                                    |
| `Enter`, `Space`                                            | Chooses the active option and closes. In the search field `Space` types.                                                       |
| `Tab`, `Shift+Tab`                                          | Cycle through what the sheet holds: the search field or list, the clear action, a footer, the close button. They never choose. |
| `Escape`                                                    | Closes without changing the value (after clearing a non-empty query).                                                          |

## Accessibility

- **Without search**: the trigger has `role="combobox"`,
  `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls` pointing at
  the listbox, and `aria-activedescendant` pointing at the active option
  while open. The list has `role="listbox"`; rows have `role="option"` with
  `aria-selected` and, when disabled, `aria-disabled`. Groups have
  `role="group"` and are named by their label.
- **With search**: the trigger is a button with `aria-haspopup="dialog"`
  and `aria-expanded`. The popup has `role="dialog"`, named by the field's
  label. The search field carries the combobox role and the
  `aria-controls` / `aria-activedescendant` wiring. A button has no value
  and a label would replace its content as its name, so the trigger is
  named with `aria-labelledby` pointing at the field label and at the
  value part, in that order ("Country, Denmark"). The button role carries
  neither `aria-required` nor `aria-readonly`, so those states are added
  to the name as visually hidden text (`labels.field.requiredText`,
  `labels.select.readonly`).
- **Sheet presentation**: the popup is a modal dialog, named by the
  field's label. Without search the list takes focus and carries
  `aria-activedescendant` itself; with search the search field does, as
  above. The trigger is inert while the sheet is open.
- Without search, the trigger is named by the field label and described by
  the description and error. `aria-required`, `aria-invalid` and
  `aria-readonly` reflect the state. It is a `<div>` and no `<button>`
  (see Decisions), so it is a tab stop by `tabindex="0"`, says
  `aria-disabled` and loses its tab stop while disabled, and the label
  names it with `aria-labelledby`: a label's `for` reaches no `<div>`. A
  press on the label gives it the focus and opens nothing, as with a native
  select.
- **With a `footer`**, `Tab` enters the footer instead of choosing and
  closing. This deviates from the pattern's `Tab` row, so that actions in
  the footer are reachable by keyboard.
- The clear button has its own name from config. It is not a tab stop:
  with a keyboard, clearing is `Backspace` / `Delete` on the trigger, which
  carries `aria-keyshortcuts` for them while there is something to clear
  ([field engine](../engines/field.md#box-controls)). The button stays
  reachable by pointer, touch and screen-reader navigation.
- The number of matches is announced politely, through the
  [announcer](../engines/announcer.md), when the list is narrowed by a
  search.
- The chevron and check marks are hidden from assistive technology;
  selection is conveyed by `aria-selected`.

## Forms

- With a `name`, a hidden input carries the value as a string
  (`String(value)`); nothing selected submits an empty string.
- `disabled` removes it from the submission; `readonly` does not.
- `form` names the form the hidden input belongs to, for a select that
  stands outside it.
- A form reset returns the select to `defaultValue`, or to the value it had
  when it mounted.
- `required` sets `aria-required` and the marker. An empty required select
  is reported through `error` by whatever validates the form; no browser
  bubble is shown.
- Autofill (a country or state field) is not supported in 1.0. This is the
  recorded exception to "input purpose" in
  [conventions §12](../../conventions.md#12-accessibility-baseline): a
  field that must be autofilled uses a `TextInput` with `autocomplete`
  until then. See open question S3.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: `data-size`, `data-field`. On the popup: `data-state`,
`data-placement`, `data-presentation`. On the listbox: `data-keyboard` while
a key put the active row where it is, and `data-sheet` in the sheet. On
options: `data-active` plus the ARIA states.

**Recipe** (`recipes.select`): `base`; `sizes.sm` / `md` / `lg`; and one
entry per part under `parts` (`control`, `trigger`, `leading`, `value`,
`clear`, `chevron`, `popup`, `searchBox`, `search`, `searchClear`, `listbox`, `group`,
`groupLabel`,
`option`, `optionCheck`, `loading`, `empty`, `footer`, `clearAction`). The
placeholder is the `value` part while nothing is selected, marked
`data-placeholder`.

Shared recipes: `field` for the frame, `control` for the box, so the
trigger matches `TextInput` exactly; `popup` for the surface and `sheet`
for the sheet presentation, so it matches `Popover` and `Menu`; `item` for
the rows, so options match menu items
([recipes](../foundations/recipes.md#shared-recipes)).

**Component tokens**: `--ui-select-popup-max-height` (of the list beside
the box, by default eight and a half rows; the search field and a footer
stay outside it), `--ui-select-popup-max-width` (24rem),
`--ui-select-option-padding`.

## Configuration

- `defaults.Select` — default props.
- Labels: `labels.select.placeholder` ("Select…"), `clear` ("Clear
  selection"), `empty` ("No options"), `noMatches` ("No matches"), `search`
  ("Search"), `loading` ("Loading…"), `matches` (`(count) => "12 results"`,
  the announced count), `clearAction` ("Clear", the action in the sheet),
  `readonly` ("read-only", read out with a searchable select's name).
- Icons: `chevronDown`, `check`, `close`, `search`, `spinner`.

## Usage sketches

```svelte
<!-- The common case -->
<Select label="Country" options={countries} bind:value={country} name="country" required />

<!-- From records, with icons and descriptions coming from the data -->
<Select
  label="Assignee"
  options={toOptions(users, {
    value: (user) => user.id,
    label: (user) => user.name,
    description: (user) => user.email,
  })}
  bind:value={assigneeId}
  searchable
/>

<!-- Options fetched per query -->
<Select
  label="Customer"
  options={results}
  bind:value={customerId}
  searchable
  filter={false}
  loading={searching}
  onquerychange={search}
/>

<!-- Custom rows, snippet passed as an attribute -->
<Select label="Status" options={statuses} bind:value={status} option={statusOption} />
```

## Decisions

- **A custom listbox, not a native `<select>`.** v0 wrapped the native
  element and had to fight its popup (theme colors per browser, a
  placeholder that submits nothing, no option content beyond text). The
  custom control removes those and gives one look everywhere (D4).
- **`null` means nothing selected.** v0 used `""`, which is also a possible
  option value.
- **`clearable` defaults to `!required`.** Carried over from v0: an optional
  select the user cannot empty again is a trap.
- **Clearing is a button and a key, not an empty row.** v0 used an empty
  option. A blank row in a custom list is confusing, and an explicit
  "none" option can still be put in `options` by a project that wants one.
- **`searchable` lives on `Select`.** A long list needs filtering without
  the field becoming a text input. When the user should type in the field
  itself, that is `Combobox`.
- **No `multiple` prop.** Carried over from v0: the value type changes, so
  it is a separate component.
- **No `trailing` content.** Other box controls have it; here the end of
  the box belongs to the clear button and the chevron.
- **`Tab` commits the active option**, when the user put the highlight
  there. This is what the ARIA pattern and native selects do. In
  `searchable` mode the highlight also moves by itself as the list narrows,
  and committing such a row on the way out would choose something the user
  never looked at, so there `Tab` commits only after an arrow key. See S1.
- **`Tab` enters a footer instead of committing.** A deviation from the
  pattern: with focus kept on the trigger and `Tab` closing the popup,
  nothing in the footer could be reached by keyboard.
- **In a sheet, focus is in the sheet.** A sheet is modal, so the trigger
  outside it is inert and cannot hold focus or the active descendant. The
  same keys work from the list instead.
- **Values are strings or numbers.** Anything richer travels as extra
  fields on the option object and is available in snippets and in the
  callback's `detail.option`.
- **No virtualization in 1.0.** The popup must stay smooth with 500
  options. Beyond that, use search with `filter={false}`.

Corrections made while building (D30):

- **The popup is written inside the field's root.** It is drawn in the top
  layer, so nothing clips it, and it takes the field's size, density and
  tokens from where it is written.
- **One surface for both presentations, as in `Popover`.** Beside the box
  the surface is `select.popup`. As a sheet it is the `sheet`, with the
  dialog role, and `select.popup` is a plain container in the sheet's body.
  The Anatomy had one element named `select.popup` in both.
- **The search field is not a `SearchInput`.** It is an input with the
  combobox role in a box of its own (`select.search-box`), with a clear
  button (`select.search-clear`, named by `labels.searchInput.clear`). It
  has no name and is never submitted, and `Enter` in it never submits the
  form the select is in.
- **The list is what scrolls beside the box**, and
  `--ui-select-popup-max-height` limits the list and not the popup: the
  search field and a footer stay where they are. In a sheet the sheet's
  body scrolls, under the search field.
- **The loading row and the empty message are outside the listbox.** A
  listbox holds options and groups and nothing else.
- **The row a key went to has a focus ring.** The listbox says so with
  `data-keyboard`. The fill alone, which the row under a pointer has, is
  too faint to say where the keyboard is.
- **A press in the list never takes focus.** The keyboard stays where it
  was: on the trigger, or in the search field. What is pressed in a footer
  does take it.
- **A character typed on a closed searchable select goes into the search
  field.** The key table had typeahead for it, which a search field has no
  use for.
- **`onquerychange` reports the empty text too** when the list closes and
  the query is cleared.
- **`Tab` in the search field forgets an arrow key once the text changes
  again.** The row that is active then is one the list put there.
- **`Shift+Tab` from the search field goes to what stands before the
  trigger**, and `Tab` to what stands after it: focus leaves the control,
  as it does from a closed select.
- **The close reason of `Tab` is `select` when it chose, and `focus-out`
  when it only closed.**
- **The clear action of the sheet clears and closes.**
- **`aria-controls` is written only while the list is in the page.** A
  server renders no list, whatever `open` says.
- **A text field the library moves focus to always shows its ring**, as it
  does when it is pressed. The search field did not in Chromium and
  Firefox after a press on the trigger; the
  [focus scope](../engines/focus-scope.md) engine was corrected.
- **The clear button of the search field can be restyled.** It was in the
  Anatomy and had no recipe part: it is `searchClear` now, in the recipe and
  in `classes`, for `MultiSelect` and `Combobox` as well. Found at the close
  of tier 1.0.
- **Without a search field the trigger is a `<div>` with the combobox role,
  not a `<button>`.** VoiceOver with WebKit reads the value of a `<button
  role="combobox">` cut short and after a comma (", Banan Fruit", ", Sele
  Fruit"), whatever stands inside the button: plain text, a span, a hidden
  text beside `aria-valuetext`. A `<span>` or `<div>` with the same role and a
  tab index is read whole ("Banana Fruit, list box pop up collapsed combo
  box"), and NVDA reads both the same. Heard on GitHub's runners on
  2026-12-05, with a page of eleven ways to write it. What follows from it:
  the label names the trigger by id, a press on the label is answered by the
  field engine, `Enter` and `Space` are the chooser's own keys as they were,
  the disabled state is `aria-disabled` without a tab stop, the text in the
  box is not selected by a double press, and `form` is a prop of the select,
  where it was an attribute of the button before. As a `<div>` the select of
  the playground is read whole: "Select… Fruit Optional, so it can be cleared,
  list box pop up collapsed combo box", and "Express Delivery required" for
  one with a value. With `searchable` the trigger stays a `<button>`: it has
  no combobox role there, and is read right.
- **What NVDA says of a searchable select after a choice is left as it
  is.** With Chromium it says "Country Denmark, button, expanded" when
  Germany has just been chosen, and with Firefox the new value and
  "expanded" still. The page is right at that moment: the trigger holds the
  new value and `aria-expanded="false"` when the focus comes back, which a
  script on the page shows. The likely reason is how NVDA is built: it
  reads a button from a copy of the page it keeps, and brings the copy up
  to date a moment after a change. That fits what was heard and is shown
  by no run. A combo box it reads as it is, so the select without search is
  said right
  ("Fruit, combo box, Banana, collapsed"), and so is VoiceOver's "Country
  Germany". Holding the focus back until NVDA has caught up would make
  everyone wait. (Heard on GitHub's runners on 2026-12-05.)

## Acceptance checklist

- [x] Renders label, trigger, description and error per the field
      contract; the `id` lands on the trigger.
- [x] Options as bare values, objects and groups all render; `value` is
      typed from the options.
- [x] Every row of every key table behaves as written, including the
      footer and sheet tables.
- [x] With a `footer`, every control in it is reachable and operable by
      keyboard in the popover and in the sheet.
- [x] Searchable: `Tab` after typing only closes; `Tab` after an arrow key
      chooses.
- [x] Sheet presentation at 320 CSS px wide, keyboard only: open, move,
      choose, clear and close all work, and focus returns to the trigger.
      Against the playground, in the three engines.
- [ ] A searchable select's trigger is announced with its label, its value,
      and "required" or "read-only" when they apply.
      The name is built and tested as written. Heard on GitHub's runners on
      2026-12-05, under VoiceOver with WebKit and NVDA with Chromium and with
      Firefox: the label and the value, "Country Denmark, button, collapsed,
      opens dialog" from NVDA and "Country Denmark dialog pop up button" from
      VoiceOver. "Required" and "read-only" have not been heard on a
      searchable select. What NVDA says after a choice is in the Decisions.
- [x] `bind:value` works both ways; `onvaluechange` and `onvaluecommit`
      fire only for user changes, with the chosen option.
- [x] Clearing: button, `Backspace`/`Delete`, and the sheet action; absent
      when not clearable, when required, and when readonly.
- [x] `disabled`: not focusable, does not open, not submitted. `readonly`:
      focusable, does not open, submitted.
- [x] A `value` with no matching option is kept and shows the empty state;
      it resolves when the option arrives.
- [x] Duplicate option values warn in development.
- [x] Search narrows by label and keywords, ignoring case and accents;
      empty groups disappear; the query clears on close; `filter={false}`
      leaves the list alone and `onquerychange` fires.
- [x] `loading` shows the loading row; the empty and no-match messages
      appear when they should.
- [x] Hidden input submits the value as a string, an empty string when
      empty; form reset returns to the reset target.
- [x] ARIA wiring matches the Accessibility section in both modes, checked
      with a screen reader in each supported browser.
      The wiring is tested in both modes and both presentations. Heard on
      GitHub's runners on 2026-12-05, under VoiceOver with WebKit and NVDA
      with Chromium and with Firefox, in the popover: the trigger as a combo
      box with its label, value, state, description and "required"; from
      NVDA the list with its name; each option with its place ("Banana, 3 of
      8"); the new value as focus returns. With search: the trigger
      as a button that opens a dialog, the count of matches as it changes ("3
      results"), and the options as before. The sheet has not been heard.
- [x] Popup: at least trigger width, flips and shifts at viewport edges,
      scrolls the selected option into view, follows the trigger on scroll.
      Following is the positioning engine's, and tested there.
- [x] Inside a `Popover` or `Dialog`, Escape closes only the select's
      popup.
- [ ] Compact viewport: opens as a sheet with the label as heading, 44 px
      rows, search fixed on top, and no keyboard raised unless searchable.
      All of it is tested but the keyboard itself, which no test browser
      has: without search, focus goes to the list and to no text field.
      What a phone does with the search field in the sheet is still to be
      looked at.
- [x] Smooth with 500 options.
      In the desktop engines, against the playground: the list opens in
      140 to 320 ms and twenty-one key presses take 60 to 220 ms. Not
      measured on a phone.
- [x] Same height as `TextInput` and `Button` at each size; light and dark;
      both densities.
- [x] Server-renders the closed control with the selected label; hydrates
      without warnings.

## Open questions

| #   | Question                                                                                                              | Leaning                                                                                                                                                                                                    |
| --- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | `Tab` with the popup open: choose the active option (the ARIA pattern, proposed) or close without changing the value? | Choose it, as native selects do, but in `searchable` mode only when the user moved the highlight with the arrow keys. Built this way. Still to be tried by hand in the playground before it is final.      |
| S2  | Should search switch on by itself for long lists (for example more than 10 options)?                                  | No. A control that changes behavior with its data is hard to predict. Use default props.                                                                                                                   |
| S3  | Browser autofill needs a real form control with `autocomplete`. Worth doing in 1.0?                                   | Not in 1.0; recorded as an exception in conventions §12, with `TextInput` plus `autocomplete` as the way to build such a field meanwhile. Specify an autofill bridge when the first address form needs it. |
