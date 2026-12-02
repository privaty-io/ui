# Listbox

Status: Approved · Tier 1.x · Phase 6 · v0: new

## Purpose

A list of options that is always visible, to pick one or several from: the
left side of a transfer between two lists, a set of saved views, a
permissions list. It is a form control. It is what the popup of a
[`Select`](./select.md) contains, placed in the page.

Use something else when:

| Need                                          | Use                            |
| --------------------------------------------- | ------------------------------ |
| Little room: the list should open on demand   | `Select`, `MultiSelect`        |
| A few options, each with a visible box or dot | `RadioGroup`, `CheckboxGroup`  |
| Rows of data with columns                     | A table (`@privaty/ui-tables`) |
| A hierarchy                                   | `Tree`                         |
| A list of actions                             | `Menu`                         |

## Anatomy

`Listbox` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts
(`field.label`, `field.marker`, `field.error`, `field.description`) plus:

| Part         | `data-ui`              | Element          | Notes                                                                                         |
| ------------ | ---------------------- | ---------------- | --------------------------------------------------------------------------------------------- |
| Root         | `listbox`              | `<div>`          | The field wrapper. Takes `class`.                                                             |
| Control      | `listbox.control`      | `<div>`          | The bordered, scrolling list. The target element.                                             |
| Group        | `listbox.group`        | `<div>`          | One per option group.                                                                         |
| Group label  | `listbox.group-label`  | `<div>`          |                                                                                               |
| Option       | `listbox.option`       | `<div>`          |                                                                                               |
| Option check | `listbox.option-check` | icon             | A check mark on the selected option; a checkbox-style indicator on every row with `multiple`. |
| Empty        | `listbox.empty`        | `<div>`          | Shown when there are no options.                                                              |
| Form inputs  | —                      | `<input hidden>` | When `name` is given.                                                                         |

## API

### Types

`OptionValue`, `OptionItem` and `OptionGroup` come from the
[option contract](../../conventions.md#9-the-option-contract). `Listbox` is
generic over the value type `V` and the option type `O`.

### Props

Rest props go to the control, the list element.

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `class`, `classes`, `ref`.

`labelPlacement`: a group control. The default comes from config;
`floating` renders as `top`. Not taken: `placeholder`, `icon`, `leading`,
`trailing`.

**Its own:**

| Prop           | Type                                                                                                                            | Default       | Notes                                                                    |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------ |
| `options`      | `readonly (V \| O \| OptionGroup<V \| O>)[]`                                                                                    | required      | Option contract.                                                         |
| `multiple`     | `boolean`                                                                                                                       | `false`       | Several options can be selected. Changes the type of `value`.            |
| `value`        | `V \| null`, or `V[]` with `multiple`                                                                                           | `null` / `[]` | Bindable. `undefined` is read as empty.                                  |
| `defaultValue` | same as `value`                                                                                                                 | initial value | Reset target.                                                            |
| `clearable`    | `boolean`                                                                                                                       | `!required`   | Single selection only: whether the user can go back to nothing selected. |
| `classes`      | field parts (`label`, `marker`, `description`, `error`) plus `control`, `group`, `groupLabel`, `option`, `optionCheck`, `empty` | —             |                                                                          |
| `ref`          | `HTMLDivElement \| null`                                                                                                        | `null`        | Bindable. The list element.                                              |

### Snippets

| Snippet  | Argument                                 | Replaces                                                          |
| -------- | ---------------------------------------- | ----------------------------------------------------------------- |
| `option` | `{ option, selected, active, disabled }` | The content of one row. The row, its role and its indicator stay. |
| `empty`  | —                                        | The message when there are no options.                            |

An option's `icon` and `description` are rendered by default.

### Callbacks

| Callback        | Arguments                     | Notes                                                                                                                        |
| --------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `onvaluechange` | `(value, { option, action })` | `action` is `"select"`, `"deselect"` or `"clear"`. `option` is the row acted on, or `null` for a range, select-all or clear. |
| `onvaluecommit` | `(value, { option, action })` | Fires together with each change.                                                                                             |

### Exported methods

| Method    | Notes                                                                               |
| --------- | ----------------------------------------------------------------------------------- |
| `focus()` | Focuses the list's tab stop: the first selected option, else the first enabled one. |

## Behavior

### The list

- A bordered box of rows. It shows about eight rows and scrolls beyond
  that; the height limit is a token and can be overridden with a class on
  the control.
- Rows show the option's icon, label and description, and are laid out by
  the shared [`item` recipe](../engines/collection.md#rows). Grouped
  options appear under their group's label.
- With no options, the `empty` message is shown.
- Options are normalized by the
  [collection engine](../engines/collection.md#items).

### Moving and choosing

Moving and choosing are separate
([collection engine](../engines/collection.md#selection)): the arrow keys
move the focused row and do not select.

**Single selection** (the default):

- Pressing a row, or `Space` or `Enter` on the focused row, selects it and
  deselects the previous one.
- With `clearable`, pressing the selected row again, or `Backspace` or
  `Delete`, clears the selection. Without it, the selected row stays
  selected.

**With `multiple`**:

- Pressing a row, or `Space` on the focused row, toggles it. No modifier
  key is needed, so it works the same with a finger.
- `Shift` + press selects everything from the last row acted on to the
  pressed one. `Shift+ArrowDown` / `Shift+ArrowUp` move and toggle the row
  moved onto. `Ctrl+A` (`Cmd+A` on macOS) selects every enabled option, or
  deselects all when all are selected.
- `value` lists the selected values in option order, whatever order they
  were picked in ([collection engine](../engines/collection.md#selection)).

In both modes:

- A `value` that matches no option is kept
  ([option contract](../../conventions.md#9-the-option-contract)).
- Disabled options are dimmed, skipped by the keyboard and cannot be
  chosen. A disabled option that is already selected stays selected.
- Typing jumps to the option that starts with the typed characters
  (typeahead).
- The focused row is kept in view. When the list first receives focus, the
  first selected row is scrolled into view.

### States

- `disabled`: not focusable; nothing can be chosen; not submitted.
- `readonly`: focusable and navigable; the selection cannot be changed; is
  submitted.
- `invalid`: the box takes the invalid style; the error text is linked.
- `required`: at least one option must be selected. Marked and announced
  by the component, enforced by validation.

### Small screens and touch

No sheet: the list is already in the page. Rows are at least 44 px tall on
coarse pointers. The list scrolls inside its box and hands scrolling on to
the page at its ends.

## Keyboard

Follows the ARIA "listbox" pattern. Focus moves to the rows (a roving tab
stop); the arrow keys stop at the ends
([collection engine](../engines/collection.md#navigation)).

| Key                                | Action                                                                                                     |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `Tab`, `Shift+Tab`                 | Into the list: to the first selected row, else the first enabled one. Then out.                            |
| `ArrowDown`, `ArrowUp`             | Next or previous enabled row. Stops at the ends.                                                           |
| `Home`, `End`                      | First or last enabled row.                                                                                 |
| `PageDown`, `PageUp`               | Ten rows down or up.                                                                                       |
| Printable characters               | Typeahead. Repeating one character cycles.                                                                 |
| `Space`                            | Selects the focused row; with `multiple`, toggles it. Part of the search while a typeahead is in progress. |
| `Enter`                            | Single selection: selects the focused row. With `multiple`: nothing.                                       |
| `Backspace`, `Delete`              | Single selection with `clearable`: clears.                                                                 |
| `Shift+ArrowDown`, `Shift+ArrowUp` | With `multiple`: moves and toggles the row moved onto.                                                     |
| `Shift+Space`                      | With `multiple`: selects from the last row acted on to the focused row.                                    |
| `Ctrl+A` / `Cmd+A`                 | With `multiple`: selects all, or deselects all when all are selected.                                      |

## Accessibility

- The control has `role="listbox"`, named by the field label and described
  by the error and the description. `aria-multiselectable="true"` with
  `multiple`. `aria-required`, `aria-invalid` and `aria-readonly` reflect
  the state.
- Rows have `role="option"` with `aria-selected` set to `true` or `false`,
  and `aria-disabled` when disabled. Groups have `role="group"` and are
  named by their label.
- One row is in the tab order; the others are focusable from script.
- Indicators and icons are hidden from assistive technology; selection is
  conveyed by `aria-selected`.
- After a range or select-all, the number of selected options is announced
  politely, through the
  [announcer](../engines/announcer.md).
- **Deviation from the pattern**: selection does not follow focus in
  single selection (the pattern allows either). Disabled options are
  skipped, as in every collection in the library.

## Forms

- With a `name`: in single selection one hidden input carries
  `String(value)`, or an empty string when nothing is selected. With
  `multiple`, one hidden input per selected value, in `value` order, and
  none when nothing is selected
  ([field engine](../engines/field.md#form-participation)).
- `disabled` removes it from the submission; `readonly` does not.
- A form reset returns it to `defaultValue`, or to the value it had when
  it mounted.
- `Enter` does not submit the owning form.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: the [field attributes](../engines/field.md#attributes);
`data-filled` while anything is selected; `data-multiple`. On options:
`data-active` on the focused row, plus the ARIA states.

**Recipe** (`recipes.listbox`): `base`; `sizes.sm` / `md` / `lg`;
`parts.control`, `group`, `groupLabel`, `option`, `optionCheck`, `empty`.

Shared recipes: `field`; `control` for the box's boundary, background,
focus ring and invalid appearance; `item` for the rows, so they match the
rows of a `Select` popup and a `Menu`.

**Component tokens**: `--ui-listbox-max-height`.

## Configuration

- `defaults.Listbox` — default props.
- Labels: `labels.listbox.empty` ("No options"), `selected`
  (`(count) => count + " selected"`, announced after a range or
  select-all).
- Icons: `check`.

## Usage sketches

```svelte
<Listbox label="Saved views" options={views} bind:value={viewId} />

<Listbox
  label="Members"
  multiple
  options={toOptions(users, { value: "id", label: "name", description: "email" })}
  bind:value={memberIds}
  name="members"
  required
  error={errors.members}
/>
```

```svelte
<!-- Custom rows, inline; or pass option={memberRow} -->
<Listbox label="Members" multiple options={members} bind:value={memberIds}>
  {#snippet option({ option })}
    <Avatar name={option.label} size="sm" /> {option.label}
  {/snippet}
</Listbox>
```

## Decisions

- **`multiple` is a prop here, although `Select` refuses one.** `Select`
  and `MultiSelect` are separate because far more than the value's type
  changes between them: what the trigger shows, what `Tab` does, whether
  the popup closes, how it submits. A listbox has no trigger and no popup;
  between its two modes only the toggle rule and the value's type differ.
  Two components would be the same component twice. The value's type
  follows the prop, as [`Calendar`](./calendar.md)'s follows its `mode`.
- **`multiple`, HTML's word**, and a boolean: there is no third selection
  mode for a form control.
- **Pressing toggles in `multiple` mode, with no modifier.** The
  modifier-key model (plain click replaces, `Ctrl`+click adds) has no
  touch equivalent and loses a selection to one stray click.
- **Selection does not follow focus**, as the collection engine sets for
  everything but radio-like groups. Arrowing through a list should not
  change a form's value.
- **`value` in option order with `multiple`.** The selection is shown in
  place, not as a sequence, so the stable order is the list's own.
- **`clearable` defaults to `!required`**, as on `Select`: an optional
  list that cannot be emptied again is a trap. Clearing is pressing the
  selected row again, because there is no box to put a clear button in.
- **A form control with a field frame**, not a bare list: it has a value,
  a name and validation like any other chooser.
- **No search, no `loading`, no drag reordering in 1.x.** Put a
  `SearchInput` above it and pass filtered `options`.

## Acceptance checklist

- [ ] Renders label, list, error and description per the field contract;
      the `id` lands on the list element.
- [ ] Options as bare values, objects and groups all render; `value` is
      typed from the options and from `multiple`.
- [ ] Every row of the key table behaves as written, in both modes.
- [ ] Single selection: choosing replaces; `clearable` allows pressing
      again, `Backspace` and `Delete` to clear; without it they do not.
- [ ] `multiple`: press and `Space` toggle; `Shift` + press and
      `Shift+Space` select ranges; `Ctrl+A` selects and deselects all;
      `value` stays in option order.
- [ ] `bind:value` works both ways, including from `undefined`; unknown
      values are kept.
- [ ] `onvaluechange` and `onvaluecommit` fire together for user changes
      only, with the option and action.
- [ ] One tab stop; it is the first selected row, else the first enabled
      one; `focus()` goes there.
- [ ] Disabled options are skipped and stay exposed; `disabled` and
      `readonly` behave per the conventions table.
- [ ] Hidden inputs: one (empty string when empty) in single selection;
      one per value, none when empty, with `multiple`. Reset restores the
      reset target.
- [ ] Roles and states match the Accessibility section, checked with a
      screen reader in each supported browser.
- [ ] Scrolls beyond the height limit and keeps the focused row in view.
- [ ] Each label placement; `floating` renders as `top`.
- [ ] Rows match `Select`'s popup rows; light and dark; both densities;
      44 px rows on coarse pointers.
- [ ] Smooth with 500 options.

## Open questions

| #   | Question                                                                             | Leaning                                                                                                         |
| --- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| LB1 | Should the listbox have a built-in search field (`searchable`), as `Select` does?    | Not in 1.x. In the page there is room for a separate `SearchInput`, and it keeps this spec small.               |
| LB2 | Should single selection be able to follow focus, for lists that drive a detail pane? | Not as a prop yet. A list that switches a pane is closer to vertical `Tabs`; see which the first project needs. |
