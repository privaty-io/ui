# MultiSelect

Status: Built (2026-12-03) · Tier 1.0 · Phase 4 · v0: new

## Purpose

Choose several options from a list that opens on demand. It is
[`Select`](./select.md) with an array value: the same props, the same popup,
the same keys, wherever that makes sense. This spec states the differences
and repeats only what is needed to read it alone.

Use something else when:

| Need                                   | Use                            |
| -------------------------------------- | ------------------------------ |
| Choosing one option                    | `Select`                       |
| A few options that fit on screen       | `CheckboxGroup`                |
| Entering values that are not in a list | `TagsInput`                    |
| An always-visible list to pick from    | `Listbox`                      |
| Toggling settings from a button        | `Menu` with `MenuCheckboxItem` |

## Anatomy

`MultiSelect` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts (root,
`field.label`, `field.marker`, `field.description`, `field.error`) plus:

| Part         | `data-ui`                   | Element                         | Notes                                                                                                                                                       |
| ------------ | --------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Root         | `multi-select`              | `<div>`                         | The field wrapper. Takes `class`.                                                                                                                           |
| Control      | `multi-select.control`      | `<div>`                         | The box. Holds the next seven parts.                                                                                                                        |
| Trigger      | `multi-select.trigger`      | `<div>`, `<button>` with search | The target element. Its hit area is the whole box, and with tags in the box it fills the box under them. Holds the placeholder.                             |
| Leading      | `multi-select.leading`      | wrapper                         | The `icon` or `leading` content. Before the trigger, not inside it.                                                                                         |
| Placeholder  | `multi-select.placeholder`  | `<span>`                        | Shown while nothing is selected. Inside the trigger.                                                                                                        |
| Tags         | `multi-select.tags`         | `<div role="list">`             | One [`Tag`](./tag.md) per selected option. Beside the trigger, not inside it, because each tag holds a remove button. Named by the field's label.           |
| Overflow     | `multi-select.overflow`     | `<span>`                        | "+3": the count of selected options that did not fit. Inside the tags, after the last one shown.                                                            |
| Clear        | `multi-select.clear`        | `<button>`                      | Only when clearable and something is selected. Beside the trigger.                                                                                          |
| Chevron      | `multi-select.chevron`      | icon                            | Decorative.                                                                                                                                                 |
| Popup        | `multi-select.popup`        | `<div>`                         | As on `Select`: beside the box it is the surface in the top layer; as a bottom sheet the surface is the `sheet`, and this is a plain container in its body. |
| Search box   | `multi-select.search-box`   | `<div>`                         | Only when `searchable`. The box around the search field, above the list.                                                                                    |
| Search       | `multi-select.search`       | `<input>`                       | Only when `searchable`.                                                                                                                                     |
| Search clear | `multi-select.search-clear` | `<button>`                      | Only while the search field holds text.                                                                                                                     |
| Listbox      | `multi-select.listbox`      | `<div>`                         | The scrolling list.                                                                                                                                         |
| Group        | `multi-select.group`        | `<div>`                         | One per option group.                                                                                                                                       |
| Group label  | `multi-select.group-label`  | `<div>`                         |                                                                                                                                                             |
| Option       | `multi-select.option`       | `<div>`                         |                                                                                                                                                             |
| Option check | `multi-select.option-check` | box with icon                   | A checkbox-style indicator on every row, checked when selected.                                                                                             |
| Loading      | `multi-select.loading`      | `<div>`                         | The loading row, while `loading`. Not an option.                                                                                                            |
| Empty        | `multi-select.empty`        | `<div>`                         | Shown when there is nothing to list.                                                                                                                        |
| Footer       | `multi-select.footer`       | `<div>`                         | Only when the `footer` snippet is given.                                                                                                                    |
| Clear action | `multi-select.clear-action` | `<button>`                      | Sheet presentation only, when clearable and something is selected.                                                                                          |
| Form inputs  | —                           | `<input hidden>`                | One per selected value, when `name` is given.                                                                                                               |

## API

### Types

`OptionValue`, `OptionItem` and `OptionGroup` come from the
[option contract](../../conventions.md#9-the-option-contract).
`MultiSelect` is generic over the entry of `options`, as `Select` is; `V`
and `O` below are the value and the option that follow from it.

```ts
type MultiSelectCloseReason =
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
`<button>` when `searchable`, as on `Select`.

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `placeholder`, `icon`, `leading`, `class`, `classes`,
`ref`.

**From the overlay contract**, with these defaults: `open` (bindable,
`false`), `placement` (`"bottom-start"`), `offset`, `flip`, `shift`,
`viewportPadding`, `matchAnchorWidth` (`true`), `presentation` (`"auto"`),
`closeOnEscape`, `closeOnOutsidePress`, `closeOnFocusOut` (`true`),
`closeOnSelect` (`false`), `keepMounted`.

**Its own.** Everything not listed here is as on `Select`.

| Prop           | Type                                               | Default       | Notes                                                                                     |
| -------------- | -------------------------------------------------- | ------------- | ----------------------------------------------------------------------------------------- |
| `options`      | `readonly (V \| O \| OptionGroup<V \| O>)[]`       | required      | Option contract.                                                                          |
| `value`        | `V[]`                                              | `[]`          | Bindable. In the order the options were chosen. `[]` is "nothing selected".               |
| `defaultValue` | `V[]`                                              | initial value | Reset target.                                                                             |
| `clearable`    | `boolean`                                          | `true`        | Shows the button that removes every selection. See [Decisions](#decisions).               |
| `searchable`   | `boolean`                                          | `false`       | As on `Select`: a search field at the top of the popup.                                   |
| `query`        | `string`                                           | `""`          | Bindable. The search text. Cleared when the popup closes.                                 |
| `filter`       | `((option: O, query: string) => boolean) \| false` | built in      | As on `Select`.                                                                           |
| `loading`      | `boolean`                                          | `false`       | As on `Select`.                                                                           |
| `form`         | `string \| null`                                   | —             | The id of the form the hidden input belongs to, when the select stands outside that form. |

### Snippets

All optional. Each works inline or as an attribute.

| Snippet   | Argument                                        | Replaces                                                                 |
| --------- | ----------------------------------------------- | ------------------------------------------------------------------------ |
| `option`  | `{ option, selected, active, disabled, query }` | The content of one option row. The row, its role and its indicator stay. |
| `tag`     | `{ option }`                                    | The content of one tag in the box. The tag and its remove button stay.   |
| `empty`   | `{ query }`                                     | The message when there are no options or no matches.                     |
| `footer`  | `{ close }`                                     | A fixed area under the list, for example "Select all" or "Done".         |
| `leading` | —                                               | Content before the tags in the box (field contract).                     |

`Select`'s `selection` snippet has no counterpart; `tag` plays that role per
selected option.

### Callbacks

| Callback        | Arguments                                    | Notes                                                                                |
| --------------- | -------------------------------------------- | ------------------------------------------------------------------------------------ |
| `onvaluechange` | `(value, { option, action })`                | `action` is `"select"`, `"deselect"` or `"clear"`. `option` is `null` for `"clear"`. |
| `onvaluecommit` | `(value, { option, action })`                | Fires together with each change. See [Decisions](#decisions).                        |
| `onopenchange`  | `(open, { reason: MultiSelectCloseReason })` | `select` occurs only when `closeOnSelect` is on.                                     |
| `onquerychange` | `(query, {})`                                | Use it to fetch options when `filter` is `false`.                                    |

### Exported methods

| Method    | Notes                |
| --------- | -------------------- |
| `focus()` | Focuses the trigger. |

## Behavior

### The box

- Shows one tag per selected option, in the order they were chosen, each
  with the option's label (and icon, if it has one) and a remove button.
  With nothing selected it shows the `placeholder`.
- **One line.** The box keeps the height of every other control of its
  size. Tags that do not fit are replaced by an overflow count ("+3") at
  the end. At least one tag is always shown; a single tag that is too wide
  is cut off with an ellipsis.
- How many tags fit is measured from the box's own width. In
  server-rendered markup, before anything can be measured, all tags are
  rendered and clipped at the edge of the box; the count appears after
  hydration without the box changing size.
- Pressing anywhere in the box other than a remove button or the clear
  button opens the popup. Pressing the overflow count opens it too; the
  full selection is visible there as checked rows.
- A tag's remove button deselects that option and keeps focus on the
  trigger. It does not open the popup.
- When `clearable` and something is selected, a clear button appears
  before the chevron. It sets the value to `[]` and keeps focus on the
  trigger.
- A value with no matching option is kept in `value` and submitted, but
  shows no tag until its option arrives (options that load later).

### The popup

As on `Select` (size, scrolling, groups, the active row, `loading`, the
`empty` message), with these differences:

- Every row has a checkbox-style indicator.
- Choosing a row toggles it: selected rows are deselected, others are
  added to the end of `value`.
- The popup stays open after a choice (`closeOnSelect` is `false`), so
  several options can be picked in one visit. With `closeOnSelect` it
  closes after each choice, like `Select`.
- When the popup opens, the active row is the first selected option in
  list order, otherwise the first enabled one. The active row does not move
  when a row is toggled.
- The order of rows never changes while the popup is open; selected
  options are not moved to the top.

### Searching

As on `Select`, including the marking of the matched parts of a label. In
addition, the query is kept while options are toggled, so several matches
for one search can be picked, and is cleared when the popup closes.

### States

- `disabled`: cannot be focused or opened; tags are dimmed and have no
  remove buttons; not submitted.
- `readonly`: can be focused; does not open; tags have no remove buttons
  and there is no clear button; is submitted.
- `invalid`: the box takes the invalid style; the error text is linked.
- Floating label: floated while the control is focused, open, or has at
  least one value.

### Small screens and touch

On a compact viewport the popup is a bottom sheet
([presentation](../engines/presentation.md)):

- The popup is the same element in both presentations, so its content is
  never moved or remounted. As a sheet it gains the
  [`Sheet`](./sheet.md)'s chrome: backdrop, handle, heading and close
  button are the sheet's parts, named `sheet.*`, styled by the shared
  `sheet` recipe and present only in this presentation. `MultiSelect` has
  no parts of its own for them.
- The field's `label` is the sheet's heading. Rows are at least 44 px
  tall.
- Focus moves into the sheet, because the trigger behind it is inert: to
  the search field when `searchable`, otherwise to the list. It returns to
  the trigger when the sheet closes
  ([focus scope](../engines/focus-scope.md#initial-focus)).
- The sheet stays open while options are toggled and is closed with its
  close button, the backdrop or a swipe down. The value already holds
  every choice made; closing confirms nothing and discards nothing.
- When `clearable` and something is selected, the sheet offers a clear
  action under the list. Its text is `labels.multiSelect.clear` ("Clear
  all").
- The search field, when present, is fixed at the top. Without
  `searchable`, opening the sheet does not raise the keyboard.
- Remove buttons on tags keep a 44 px hit area on coarse pointers.

## Keyboard

Follows the ARIA "select-only combobox" pattern with a multi-selectable
listbox.

**Trigger focused, popup closed**

| Key                                            | Action                                                                  |
| ---------------------------------------------- | ----------------------------------------------------------------------- |
| `Enter`, `Space`, `ArrowDown`, `Alt+ArrowDown` | Opens; the first selected option is active, else the first enabled one. |
| `ArrowUp`, `Home`                              | Opens with the first option active.                                     |
| `End`                                          | Opens with the last option active.                                      |
| Printable characters                           | Opens and makes the first matching option active.                       |
| `Backspace`                                    | Deselects the most recently chosen option (the last tag).               |

**Popup open** (focus stays on the trigger; the active row is highlighted)

| Key                    | Action                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------- |
| `ArrowDown`, `ArrowUp` | Next or previous enabled option. Stops at the ends.                                   |
| `Home`, `End`          | First or last enabled option.                                                         |
| `PageDown`, `PageUp`   | Ten options down or up.                                                               |
| Printable characters   | Typeahead: first option starting with what was typed. Repeating one character cycles. |
| `Enter`, `Space`       | Toggles the active option. The popup stays open unless `closeOnSelect`.               |
| `Alt+ArrowUp`          | Closes. Nothing is toggled.                                                           |
| `Tab`, `Shift+Tab`     | Closes and moves focus on. Nothing is toggled. With a `footer`, see below.            |
| `Escape`               | Closes. Choices already made are kept.                                                |

**Popup open with `searchable`** (focus is in the search field)

Same as above, except that printable characters and `Space` type into the
search field (`Enter` toggles), `Home` and `End` move the text cursor,
`Backspace` edits the query and never removes a tag, and `Escape` clears a
non-empty query first and closes on the second press.

**Popup open with a `footer`**

| Key         | Action                                                                                                                                             |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Tab`       | From the trigger or the search field: moves into the footer, without closing. From the footer's last element: closes the popup and moves focus on. |
| `Shift+Tab` | From the footer's first element: back to the trigger or the search field. From there: as without a footer.                                         |

**Sheet presentation** (focus is inside the sheet: in the search field, or
on the list)

| Key                                                         | Action                                                                                                      |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `ArrowDown`, `ArrowUp`, `Home`, `End`, `PageDown`, `PageUp` | As in the open popup. With `searchable`, `Home` and `End` move the text cursor.                             |
| Printable characters                                        | Typeahead, or typing into the search field.                                                                 |
| `Enter`, `Space`                                            | Toggles the active option. In the search field `Space` types.                                               |
| `Tab`, `Shift+Tab`                                          | Cycle through what the sheet holds: the search field or list, the clear action, a footer, the close button. |
| `Escape`                                                    | Closes (after clearing a non-empty query). Choices already made are kept.                                   |

## Accessibility

- **Without search**: the trigger has `role="combobox"`,
  `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls` and, while
  open, `aria-activedescendant`. The list has `role="listbox"` and
  `aria-multiselectable="true"`; every row has `role="option"` with
  `aria-selected` set to `true` or `false`.
- **With search**: as on `Select`: the trigger is a button with
  `aria-haspopup="dialog"`, the popup is a dialog named by the field's
  label, and the search field carries the combobox role and wiring.
- **Sheet presentation**: the popup is a modal dialog, named by the
  field's label. Without search the list takes focus and carries
  `aria-activedescendant` itself. The trigger is inert while the sheet is
  open.
- The selection, for assistive technology, is the labels of the selected
  options as one comma-separated text in a visually hidden value element,
  so the whole selection is read with the control, including what is
  behind the overflow count.
- Without search, the trigger is named by the field label and the value
  element is its value. It is a `<div>` there, for the reason and with the
  consequences `Select` records: a tab stop by `tabindex`, `aria-disabled`,
  and a label that names it by id. With search the trigger is a plain button, which
  has no value and whose label would replace its content as its name, so
  it is named with `aria-labelledby` pointing at the field label and at the
  value element, in that order. The button role carries neither
  `aria-required` nor `aria-readonly`, so those states are added to the
  name as visually hidden text (`labels.field.requiredText`,
  `labels.multiSelect.readonly`).
- **With a `footer`**, `Tab` enters the footer instead of closing. This
  deviates from the pattern's `Tab` row, so that "Select all" or "Done" in
  the footer are reachable by keyboard.
- Each tag's remove button is named by the [`Tag`](./tag.md) itself: its
  own text `labels.tag.remove` followed by the tag's label ("Remove
  Denmark"). Remove
  buttons and the clear button are not tab stops: any option can be
  deselected from the list, `Backspace` removes the last, and repeating it
  empties the control. The trigger carries `aria-keyshortcuts="Backspace"`
  while something is selected
  ([field engine](../engines/field.md#box-controls)). The buttons stay
  reachable by pointer, touch and screen-reader navigation.
- Toggling an option is conveyed by the row's `aria-selected` change. When
  a tag is removed from the box or everything is cleared, the new number of
  selected options is announced politely.
- The number of matches is announced politely when a search narrows the
  list. Both announcements go through the
  [announcer](../engines/announcer.md).
- The overflow count, chevron and row indicators are hidden from assistive
  technology.

## Forms

- With a `name`, one hidden input per selected value carries
  `String(value)`, in `value` order, all under the same name, so
  `FormData.getAll(name)` returns them.
- Nothing selected submits nothing for that name, as a native
  multiple-select does ([field engine](../engines/field.md#form-participation)).
- `disabled` removes it from the submission; `readonly` does not.
- A form reset returns it to `defaultValue`, or to the value it had when
  it mounted.
- `required` sets `aria-required` and the marker. An empty required
  control is reported through `error` by whatever validates the form.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: `data-field` and the other
[field attributes](../engines/field.md#attributes). On the popup:
`data-state`, `data-placement`, `data-presentation`. On options:
`data-active` plus the ARIA states.

**Recipe** (`recipes.multiSelect`): `base`; `sizes.sm` / `md` / `lg`; and
one entry per part under `parts` (`control`, `trigger`, `leading`,
`placeholder`, `tags`, `overflow`, `clear`, `chevron`, `popup`,
`searchBox`, `search`, `searchClear`, `listbox`, `group`, `groupLabel`, `option`, `optionCheck`, `loading`,
`empty`, `footer`, `clearAction`).

Shared recipes: `field`; `control` for the box; `popup` and `sheet` for the
popup; `item` for rows. Tags are `Tag` components and take their skin from
`recipes.tag`.

**Component tokens**: `--ui-multi-select-popup-max-height` (of the list
beside the box, as on `Select`), `--ui-multi-select-popup-max-width`
(24rem), `--ui-multi-select-tag-max-width` (12rem: the width at which one
tag is cut off).

## Configuration

- `defaults.MultiSelect` — default props.
- Labels: `labels.multiSelect.placeholder` ("Select…"), `clear` ("Clear
  all", the clear button's name and the text of the sheet's clear action),
  `selected` (`(count) => count + " selected"`, announced after a
  removal), `empty` ("No options"), `noMatches` ("No matches"), `search`
  ("Search"), `loading` ("Loading…"), `matches`
  (`(count) => "12 results"`, the announced count), `readonly`
  ("read-only", read out with a searchable control's name). Tag remove
  buttons use `labels.tag.remove`.
- Icons: `chevronDown`, `check`, `close`, `search`, `spinner`.

## Usage sketches

```svelte
<!-- The common case -->
<MultiSelect label="Countries" options={countries} bind:value={selected} name="countries" />

<!-- Long list, from records -->
<MultiSelect
  label="Reviewers"
  options={toOptions(users, { value: "id", label: "name", description: "email" })}
  bind:value={reviewerIds}
  searchable
/>

<!-- Custom tag content, inline -->
<MultiSelect label="Labels" options={labels} bind:value>
  {#snippet tag({ option })}
    <ColorDot color={option.color} /> {option.label}
  {/snippet}
</MultiSelect>

<!-- The same snippet passed as an attribute -->
<MultiSelect label="Labels" options={labels} bind:value tag={labelTag} />
```

## Decisions

- **A separate component, not `Select multiple`.** The value type changes
  from `V | null` to `V[]`, and with it the trigger, the keys and the form
  submission. Carried over from `Select`'s decisions.
- **Same API as `Select` wherever possible.** Props, snippets, labels and
  recipe parts keep their names, so knowing one is knowing both.
- **`clearable` defaults to `true`, not `!required`.** On `Select` the
  prop decides whether the user can get back to "nothing selected". Here
  that is always possible, one tag at a time, so the prop only controls
  the clear-all button, and hiding it for required fields would protect
  nothing.
- **`closeOnSelect` defaults to `false`.** Picking several options is the
  point; reopening the popup for each would work against it.
- **`Tab` does not toggle the active option.** On `Select`, `Tab` commits
  the highlighted option because a selection is the expected outcome. Here
  the outcome is already in `value`, and silently adding one more on the
  way out would be a surprise.
- **`Tab` enters a footer, and in a sheet focus is in the sheet**, both as
  on [`Select`](./select.md#decisions) and for the same reasons.
- **The placeholder is its own part.** `Select` shows its placeholder in
  the value part; here there is no value part, only tags, so the
  placeholder needs an element of its own.
- **`value` is in selection order**, as the
  [collection engine](../engines/collection.md#selection) defines for
  multiple selection. Tags appear in that order, so the newest is last and
  `Backspace` removes it.
- **One line with an overflow count.** A box that grows with its tags
  breaks "same size, same height" and pushes a form around as options are
  picked. See MS1.
- **`onvaluecommit` fires with every change.** A toggle has no in-between
  state. A consumer that wants "the user is done" listens for the popup
  closing with `onopenchange`.
- **Rows do not reorder.** Moving selected options to the top while the
  popup is open makes rows jump under the pointer.
- **An unmatched value is submitted but not shown.** The option contract
  keeps unmatched values; dropping them from the form would lose data when
  options load late.

Corrections made while building (D30):

- **The trigger lies under the tags.** With tags in the box the trigger
  fills the box, and the tags stand over it, so a press on a tag is a press
  on the trigger. Only a tag's button takes a press of its own. The leading
  content stands before the trigger and the placeholder inside it; the
  Anatomy had both as parts of the box without saying where.
- **The count is inside the tags**, after the last one shown, so the row
  measures what room it has by itself.
- **Tags that are not shown stay in the page**, hidden, inert and out of
  the line, because their widths are what the count is worked out from.
  How many fit is measured again when the box changes size, when the tags
  or their texts change, and when a font arrives.
- **No more than 24 tags are drawn.** What is chosen beyond them is in the
  count. No box shows more, and five hundred choices would otherwise be
  five hundred tags.
- **`Backspace` takes away the last value that has a tag.** A value with
  no option has none and stays. `Delete` does nothing: there is no caret
  for it to work forward from.
- **Removing from the box announces how many values are left**, counting
  those with no tag as well.
- **The clear button is there while `value` holds anything**, also when
  none of it has a tag, as on `Select`.
- **`Alt+ArrowUp` closes with the reason `trigger`, and `Tab` with
  `focus-out`.**
- **The clear action of the sheet leaves the sheet open**, and moves focus
  to the list or the search field: the action goes with what it cleared.
- **`labels.multiSelect.clear` is both the clear button's name and the
  text of the sheet's action.** There is no `clearAction` label here.
- **A disabled control's tags are dimmed with the box**, and not a second
  time as tags.
- **The remove button of a tag in the box is no tab stop** because the
  control says so to the tags it renders; `Tag` has no prop for it.
- **`defaultValue` is only read.** Every change writes a new list to
  `value`.
- **The popup's parts and the search field are `Select`'s**, with its
  corrections: `multi-select.search-box`, `multi-select.search-clear`, the
  loading row and the empty message outside the listbox, and the list as
  what `--ui-multi-select-popup-max-height` limits.

- **Tags under a floating label are lower** (`control height − 0.75rem`),
  and stand at the foot of the box. At the height they have elsewhere they
  reached into the label's line and touched its text. Found while building
  `TagsInput`, which has the same.
- **Without a search field the trigger is a `<div>` with the combobox
  role**, as on [`Select`](select.md#decisions): VoiceOver reads the value
  of a `<button>` with that role cut short. `form` is a prop for the same
  reason as there.

## Acceptance checklist

- [x] Renders label, box, description and error per the field contract;
      the `id` lands on the trigger.
- [x] `bind:value` works both ways with an array; `undefined` is accepted
      as empty; the component writes `[]`, never `null`.
- [x] Choosing toggles; `value` is in selection order; the popup stays
      open; `closeOnSelect` closes it after each choice.
- [x] `onvaluechange` and `onvaluecommit` fire for user changes only, with
      the option and the action.
- [x] Tags: one per selected option, removable by pointer; removal keeps
      focus on the trigger and does not open the popup.
- [x] Overflow: tags that do not fit collapse into a count; at least one
      tag stays; the box height never changes; server markup hydrates
      without a size change.
      The last against the playground, in the three engines.
- [x] Every row of every key table behaves as written, including the
      footer and sheet tables; `Tab` and `Escape` toggle nothing.
      The keys that are `Select`'s are tested there; the ones that differ
      here.
- [x] With a `footer`, every control in it is reachable and operable by
      keyboard in the popover and in the sheet.
- [x] Sheet presentation at 320 CSS px wide, keyboard only: open, move,
      toggle, clear and close all work, and focus returns to the trigger.
      Against the playground, in the three engines.
- [x] `Backspace` on the closed trigger removes the last tag; in the
      search field it only edits the query.
- [x] Clear-all: button and sheet action; absent when `clearable` is
      `false`, when read-only and when nothing is selected.
- [x] `disabled` and `readonly` behave per the conventions table; neither
      shows remove buttons.
- [x] A value with no matching option is kept and submitted, and gets its
      tag when the option arrives.
- [x] Search narrows the list and keeps the query across toggles; the
      query clears on close.
- [x] Hidden inputs: one per value, in order; none when empty; form reset
      returns to the reset target.
- [ ] ARIA wiring matches the Accessibility section in both modes; the full
      selection is read with the trigger; removals are announced.
      The wiring, the text of the selection and the announcements are tested.
      Heard on GitHub's runners on 2026-12-05, under VoiceOver with WebKit and
      NVDA with Chromium and with Firefox, without search: the trigger as a
      combo box with its label, description and what is chosen ("Fruit, combo
      box, Banana, Blueberry, Cherry, collapsed"), the list, each option with
      its place, and "selected" from NVDA as one is chosen. VoiceOver says
      nothing as an option is chosen, and the whole selection once the list is
      closed. NVDA takes the first `Escape` for itself, to leave its focus
      mode, and the list closes for the second. After `Backspace` NVDA says "2
      selected"; what VoiceOver says then was not caught. With search it has
      not been heard.
- [x] Compact viewport: sheet with the label as heading, 44 px rows, stays
      open across toggles, offers "Clear all".
- [x] Floating label floats when focused, open or non-empty.
- [x] Same height as `Select` and `TextInput` at each size, with zero, one
      and many values; light and dark; both densities.
- [x] Smooth with 500 options.
      In the desktop engines, against the playground: the list opens in
      150 to 370 ms and narrows for two typed characters in 100 to 150 ms.
      Not measured on a phone.

## Open questions

| #   | Question                                                                                                | Leaning                                                                                         |
| --- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| MS1 | Should the box be able to grow and wrap its tags instead of collapsing them into a count?               | Not in 1.0. If a form needs it, add an opt-in prop later; the one-line box stays the default.   |
| MS2 | Should there be a built-in "Select all" row?                                                            | No. It is ambiguous with search and groups. The `footer` snippet covers the cases that want it. |
| MS3 | Should a cap on the number of selections be a prop?                                                     | No. It is validation: report it through `error`.                                                |
| MS4 | Should arrow keys on the closed trigger move through the tags, to remove one in the middle by keyboard? | Not in 1.0. The list already lets a keyboard user deselect any option.                          |
