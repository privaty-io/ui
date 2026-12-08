# FilterBar

Status: Built (2026-12-08) · Tier 1.0 · Phase 4 · v0: `FilterBar` in
`@privaty/ui-tables`, reworked and moved

## Purpose

A row of controls for filtering a list: a quick search, preset toggles and
choices, the active conditions as removable chips, and an editor for
adding or changing one condition. Everything it offers (which fields,
which operators, which kind of value) comes from the definition of a
[query state](../state.md), and everything it does is a change to that
state's filter.

It is independent of any table. It can sit in a toolbar, a sidebar or
anywhere else, and can filter something that is not a table; whatever
shows the rows reads the same state
([using it with a table](../README.md#using-it-with-a-table)).

It is built from core controls only:
[`SearchInput`](../../core/components/search-input.md),
[`Select`](../../core/components/select.md),
[`MultiSelect`](../../core/components/multi-select.md),
[`Tag`](../../core/components/tag.md),
[`Popover`](../../core/components/popover.md),
[`Button`](../../core/components/button.md),
[`ToggleButton`](../../core/components/toggle-button.md),
[`TagsInput`](../../core/components/tags-input.md) and the text, number and
date inputs.

Use something else when:

| Need                                                 | Use                                                                                   |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Only a search field, somewhere else on the page      | Core's `SearchInput` with [`queryState.search()`](../state.md#driving-a-search-field) |
| One search box over a list, with no query definition | Core's `SearchInput` and a filter in the page                                         |
| A fixed set of filter fields laid out as a form      | Core controls that write the state's `where`                                          |
| Conditions joined by "or", or nested groups          | Not in 1.0 ([QU10](#open-questions))                                                  |

## Anatomy

| Part            | `data-ui`                    | Element    | Notes                                                                                                                                                                                                      |
| --------------- | ---------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Root            | `filter-bar`                 | `<div>`    | The target element. `role="group"`. Wraps onto further lines when narrow.                                                                                                                                  |
| Search          | `filter-bar.search`          | `<div>`    | When the state has search fields and `search` is on. Holds a core `SearchInput`.                                                                                                                           |
| Preset          | `filter-bar.preset`          | `<div>`    | One for each preset, around a core `ToggleButton` or `Select`. The control keeps its own `data-ui`.                                                                                                        |
| Chips           | `filter-bar.chips`           | `<ul>`     | The active conditions. Not rendered when there are none.                                                                                                                                                   |
| Chip            | `filter-bar.chip`            | `<li>`     | Holds a core [`Tag`](../../core/components/tag.md) in its pressable, removable form. Pressing the tag opens the editor for that condition; the label button and the remove button are the tag's own parts. |
| Add             | `filter-bar.add`             | `<button>` | A core `Button` with the `filter` icon, and the trigger of the popover for a new condition.                                                                                                                |
| Count           | `filter-bar.count`           | —          | A core [`Badge`](../../core/components/badge.md) on the Add button with the number of chips, when there are any. `aria-hidden`: the list of chips says how many there are.                                 |
| Clear           | `filter-bar.clear`           | `<button>` | A core `Button`, `variant="text"`. Only while there is something to clear.                                                                                                                                 |
| Extra           | `filter-bar.extra`           | `<div>`    | When `children` is given.                                                                                                                                                                                  |
| Editor          | `filter-bar.editor`          | `<div>`    | The three controls and the footer, in a core `Popover` of the chip or of the Add button. Rendered only while that popover is open.                                                                         |
| Editor field    | `filter-bar.editor-field`    | `<div>`    | Around a core `Select` of the fields.                                                                                                                                                                      |
| Editor operator | `filter-bar.editor-operator` | `<div>`    | Around a core `Select` of the field's operators.                                                                                                                                                           |
| Editor value    | `filter-bar.editor-value`    | `<div>`    | Around the control for the operand. Not rendered for an operator that takes none. See [The value control](#the-value-control).                                                                             |
| Editor footer   | `filter-bar.editor-footer`   | `<div>`    | Cancel and Apply.                                                                                                                                                                                          |

## API

### Types

None of its own. `QueryState`, `QueryPreset` and `QueryStateEntry` are in
[query state](../state.md#api).

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLDivElement>`.

| Prop                   | Type                                                                         | Default                                     | Notes                                                                                                                                                                 |
| ---------------------- | ---------------------------------------------------------------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `queryState`           | `QueryState`                                                                 | required                                    | The query state this bar shows and changes. Its definition gives the fields, operators, kinds and allowed values; its options give the presets and the search fields. |
| `fields`               | `readonly string[]`                                                          | every filterable field, in definition order | Which fields the editor offers, and in which order.                                                                                                                   |
| `fieldLabels`          | `Partial<Record<string, string>>`                                            | —                                           | Display name per field. A field without one shows its name.                                                                                                           |
| `formatValue`          | `(field: string, value: string \| number \| boolean) => string \| undefined` | —                                           | Display text of a value: in chips and as option labels of allowed values. Nothing for a value the bar is to word itself.                                              |
| `search`               | `boolean`                                                                    | the state has search fields                 | Shows the quick search. Set it to `false` when the search field is elsewhere on the page.                                                                             |
| `editorLabelPlacement` | `LabelPlacement`                                                             | `"floating"`                                | Of the three controls in the condition editor. See [Labels](#labels).                                                                                                 |
| `size`                 | `Size`                                                                       | from density                                | Of every control in the bar.                                                                                                                                          |
| `disabled`             | `boolean`                                                                    | `false`                                     | Disables every control in the bar.                                                                                                                                    |
| `children`             | `Snippet`                                                                    | —                                           | Extra controls, after the built-in ones.                                                                                                                              |
| `class`                | `ClassValue`                                                                 | —                                           | Root.                                                                                                                                                                 |
| `classes`              | parts: every part in Anatomy                                                 | —                                           | In camelCase: `editorField`, `editorFooter`.                                                                                                                          |
| `ref`                  | `HTMLDivElement \| null`                                                     | `null`                                      | Bindable.                                                                                                                                                             |

### Snippets

Only `children`.

### Callbacks

None. Changes are reported by the state's `onchange`, with the reason
(`"condition"`, `"search"`, `"preset"`, `"clear"`).

### Exported methods

None.

## Behavior

### A view of the state

The bar keeps no filter of its own. What it shows is the state's
[entries](../state.md#the-filter-as-entries), search text and preset
states, and every action calls the state. A filter that came from a URL or
from other code is therefore shown the same as one built in the bar.

The only private state is what has not been applied yet: the text being
typed into the search, and the draft in an open editor.

### Layout

Left to right: search, presets, chips, the Add button, the Clear button,
then `children`. The row wraps when it does not fit; nothing is hidden or
collapsed. The search has a fixed comfortable width and takes the full
row when the bar is narrower than twice that.

### Quick search

- Shown when the state has `searchFields` and `search` is not `false`. A
  core `SearchInput` with the props of
  [`queryState.search()`](../state.md#driving-a-search-field): labelled
  `labels.filterBar.search` with the label visually hidden, and the same
  text as placeholder.
- Its behavior is the state's: written after the debounce while typing,
  at once on `Enter` and on clear; trimmed; empty text removes the search
  from the filter; it follows a filter changed from outside unless the
  user is typing.

### Presets

- A **toggle preset** is a core
  [`ToggleButton`](../../core/components/toggle-button.md) with the
  preset's label (and icon), pressed while the preset is on. Pressing it
  calls `queryState.setPreset` with the other state.
- A **select preset** is a core `Select` labelled with the preset's
  label. It always has a choice, because a select preset must have one
  option without a fragment, which is what shows when the filter carries
  none of the others ([presets](../state.md#presets-1)). Choosing an
  option sets the preset to it.
- The pressed state and the chosen option are read from
  `queryState.presetState`, so they are also set by a value from elsewhere.
- Which presets exist, what they contribute and how a view starts with
  them is the state's ([presets](../state.md#presets-1)).

### Chips

Each `condition` entry of the state is a chip: a core
[`Tag`](../../core/components/tag.md) in its pressable, removable form.
The tag's label is a button, with the remove button beside it, not inside
it.

- **Text.** `<field> <operator> <value>`, from `fieldLabels`, the
  operator labels in config and the value's display text. A flag operator
  has no value ("Deleted at is empty"). A list shows its values separated
  by commas. Long text is cut off by the tag.
- **Value text.** `formatValue(field, value)` when given. Otherwise:
  strings as they are, numbers and dates in the config locale's format,
  booleans as `labels.filterBar.true` and `labels.filterBar.false`.
- **Pressing the chip** opens the editor on that condition.
- **The remove button** is the tag's own and removes the entry.
- **Focus after removing**: the next chip, else the previous one, else
  the Add button.
- Chips are in the order of the filter. A new condition is added after
  the existing ones.
- Two conditions on the same field are two chips (price at least 10,
  price at most 100).
- **Entries the bar cannot edit.** A `custom` entry (an `or` or `not`
  group that is neither the search nor a preset) is shown as a chip with
  the text `labels.filterBar.custom`. It can be removed and cannot be
  opened.
- The Add button carries the number of chips as a badge.

### The condition editor

One editor at a time, shown in a core `Popover`: the Add button's for a
new condition, the chip's own for an existing one. Opening one closes the
other. Its title is `labels.filterBar.addTitle` or
`labels.filterBar.editTitle`.

It has three controls and two actions:

| Control  | What it is                                                                                     |
| -------- | ---------------------------------------------------------------------------------------------- |
| Field    | A `Select` of the offered fields.                                                              |
| Operator | A `Select` of the operators the definition grants the chosen field, in the definition's order. |
| Value    | Depends on the operator and the field. See [The value control](#the-value-control).            |
| Cancel   | Closes the editor without changing anything.                                                   |
| Apply    | Validates and writes the condition, then closes.                                               |

- **A new condition** starts with the first offered field and that
  field's first operator, so the common case is: press Add, type a value,
  press `Enter`.
- **Changing the field** keeps the operator if the new field grants it,
  else takes the new field's first. The value is kept when the new
  control can hold it, else cleared.
- **Changing the operator** keeps the value when the control stays the
  same kind.
- **Applying** checks the draft in two steps. First the bar itself
  rejects a blank operand (an empty text, no number, no date, an empty
  list) for an operator that takes one, with
  `labels.filterBar.missingValue`: the engine accepts an empty string as a
  valid operand, so its validation would let "name contains nothing"
  through. Then it calls `queryState.addCondition` or
  `queryState.replaceCondition`, which validate with the engine. With issues
  from either step, nothing is written: the value control shows the
  message (`labels.filterBar.issue(issue)` for a validation issue) and
  keeps focus. Without, the popover closes; focus returns to the Add
  button or the chip.
- **`Enter`** applies from a typed-entry value control (`TextInput`,
  `NumberInput`, the segments of a `DatePicker`, a `TagsInput` whose input
  is empty). The other value controls keep `Enter` for themselves; see
  [Keyboard](#keyboard). **`Escape`**, an outside press and Cancel close
  without applying.
- Initial focus is on the value control for a new condition whose first
  field needs a value, else on the field select. As a sheet the editor
  starts on the field select whatever it holds: a sheet starts in no text
  field, so that the keyboard of a phone comes up for a press and not with
  the sheet ([focus scope](../../core/engines/focus-scope.md)).
- The editor is rendered only while open. Editing one chip and then
  another reuses nothing from the first draft.
- A definition with no filterable field hides the Add button.

### The value control

Chosen as the engine
[recommends](../../query/ui-integration.md#choosing-an-editor), with these
core controls:

| Operator shape | Field              | Control                                                                |
| -------------- | ------------------ | ---------------------------------------------------------------------- |
| `flag`         | any                | None. The operator is the whole condition.                             |
| `text`         | any                | `TextInput`.                                                           |
| `value`        | has allowed values | `Select` of the allowed values.                                        |
| `value`        | `string`           | `TextInput`.                                                           |
| `value`        | `number`           | `NumberInput`.                                                         |
| `value`        | `boolean`          | `SegmentedControl` with the two values.                                |
| `value`        | `date`             | `DatePicker`. Its ISO value is the operand.                            |
| `list`         | has allowed values | `MultiSelect` of the allowed values.                                   |
| `list`         | otherwise          | [`TagsInput`](../../core/components/tags-input.md): one tag per value. |

Options made from allowed values are labelled with `formatValue`, else
the value as a chip would show it.

- **The tags of a number field** are read as numbers, as the config
  locale writes them, when the condition is applied. A tag that is no
  number is left as text, and the engine refuses it with its own issue.
  Where the locale writes a decimal comma, a comma does not end a tag
  there: `;` does.
- **The `DatePicker`** belongs to no form (`form=""`), also when the bar
  stands in one; see [Keyboard](#keyboard).

### Labels

A filter bar is a dense layout: its controls have no room for a label
row.

| Control                     | Label                                           | Placement                                                                                                                                                                                                                               |
| --------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Quick search                | `labels.filterBar.search`                       | `hidden`; the placeholder and the search icon say what it is.                                                                                                                                                                           |
| A select preset             | The preset's `label`                            | `start`: the name beside the control, at the bar's height.                                                                                                                                                                              |
| The editor's three controls | `labels.filterBar.field`, `.operator`, `.value` | `editorLabelPlacement`, by default `floating`: the name inside each box ([D11](../../README.md#decisions-so-far)). The same default as a table's row editors (D20), for the same reason: the control has to say what it is where it is. |

- The placements are set through core's
  [`setFieldContext`](../../core/engines/field.md#fieldset), so they are
  defaults for the controls inside and nothing else.
- **No required markers.** Inside the editor the marker policy is
  `none`: all three controls are always required, and marking every one
  says nothing. A missing value is reported when applying
  ([the condition editor](#the-condition-editor)).
- The value control's label is the chosen field's display name when
  floating, so the box reads "Price" above the number, not "Value".

### Clearing

The Clear button is shown while the state is
[`filtered`](../state.md#filtered-and-clear): while its filter differs
from the filter the view started with. It calls `clear()` on the state,
which returns the filter to that starting filter in one change: chips the
user added are removed, uneditable ones included, the search is emptied,
and each preset returns to its initial state. A condition the view started
with (from the state's `initialValue`) is part of the starting filter and
stays as a chip. After Clear the state is not filtered, so the button
goes away.

### Disabled

`disabled` disables the search, the presets, Add and Clear, and an open
editor closes. Each chip is rendered as a disabled `Tag` with no `onclick`:
its label is plain text, not a button, and its remove button is disabled,
so a disabled bar has nothing to press.

### Small screens and touch

- The bar wraps; the search takes a full row.
- The condition editor is a core `Popover` with `presentation="auto"`, so
  on a compact viewport it opens as a bottom sheet with its title as the
  heading, and its controls are as wide as the sheet. The selects and the
  date picker inside it open as sheets above it, as the
  [presentation engine](../../core/engines/presentation.md) specifies.
- Chips and their remove buttons meet the touch hit area through `Tag`.

### Server rendering

The bar renders its search text, preset states and chips from the state
on the server. The editor is closed. Nothing is written during rendering.

## Keyboard

| Where                                                                                        | Key                   | Action                                                                                                                                     |
| -------------------------------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Anywhere in the bar                                                                          | `Tab`, `Shift+Tab`    | Next or previous control: search, presets, each chip, Add, Clear. Whether a chip's remove button is a tab stop of its own is `Tag`'s rule. |
| The search                                                                                   | `Enter`               | Writes the search at once.                                                                                                                 |
| The search                                                                                   | `Escape`              | With text: clears it and writes. Without: not handled.                                                                                     |
| A toggle preset                                                                              | `Enter`, `Space`      | Flips it.                                                                                                                                  |
| A chip                                                                                       | `Enter`, `Space`      | Opens the editor on that condition.                                                                                                        |
| A chip                                                                                       | `Delete`, `Backspace` | Removes the condition.                                                                                                                     |
| A chip's remove button                                                                       | `Enter`, `Space`      | Removes the condition.                                                                                                                     |
| A typed-entry value control (`TextInput`, `NumberInput`, a `DatePicker`'s segments)          | `Enter`               | Applies.                                                                                                                                   |
| A `TagsInput` value control                                                                  | `Enter`               | With a draft: adds it as a value, as that control specifies. With an empty input: applies.                                                 |
| A chooser as value control (`Select`, `MultiSelect`, `SegmentedControl`, an open date popup) | `Enter`               | The control's own key: opens it, or chooses in it. It does not apply; Apply is the next tab stop.                                          |
| The editor                                                                                   | `Escape`              | Closes without applying. An open popup inside it closes first.                                                                             |

`Enter` in the bar never submits a form the bar happens to be inside. Core's
typed-entry controls submit their owning form on `Enter` (a `TagsInput`
does so with an empty input); the bar prevents that default, which is the
opt-out the
[field engine](../../core/engines/field.md#form-participation) defines,
and applies the condition instead. For the search that is the `onkeydown`
of [`queryState.search()`](../state.md#driving-a-search-field). For the
value control it is a listener on the box around it, which runs after the
control's own handler. It asks core whether the key is an `Enter` that
commits and not one that ends a composition (`commitsWithEnter`), and
applies only where a value is typed: a key the control used for itself,
the draft of a `TagsInput` that became a tag, has had its default
prevented by then and applies nothing. The segments of a `DatePicker` submit their form by
script, before any listener further out has run, so the picker is given
`form=""` and has no form to submit. Choosers never submit with `Enter`,
so there is nothing to prevent there.

## Accessibility

- The root is a `role="group"` named `labels.filterBar.label`; a consumer
  can rename it with `aria-label` or `aria-labelledby`.
- The chips are a list (`<ul>`), named `labels.filterBar.conditions`, so
  the number of active conditions is announced on entering it.
- A chip is named by its full text, also when the visible text is cut
  off. Its label button carries the editor popover's trigger attributes
  (`aria-haspopup="dialog"`, `aria-expanded`), which the bar passes to the
  tag.
- A chip's remove button is named by `Tag`: its own "Remove" text from
  core's config followed by the chip's text. The bar adds no label of its
  own for it.
- A toggle preset exposes its state with `aria-pressed`.
- The editor is a popover named by its title; its controls are named by
  their labels wherever those are placed. A validation message is tied to
  the value control and announced, as the
  [field engine](../../core/engines/field.md) specifies.
- Focus is managed on every removal and on closing the editor, so it is
  never lost to the page.
- The bar announces nothing itself when the filter changes. The feedback
  is the changed result, which whatever shows the rows announces: a table
  announces its row count when the rows arrive
  ([table data model](../../tables/data.md#announcements)).
- Operators are worded, not shown as symbols, so chips read naturally.

## Forms

Not a form control. Its controls have no `name` and are never part of a
submission, also when the bar is rendered inside a `<form>`. The
condition editor is not a form: its draft is validated by the query
engine, not by the forms package.

## Styling hooks

**Attributes on the root**: `data-ui="filter-bar"`, `data-size` when
`size` is set, `data-filtered` while the state is filtered.

**Recipe** (`recipes.filterBar`):

| Key                                                                              | Styles                                                                                                                                |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `base`                                                                           | The wrapping row and its gaps                                                                                                         |
| `parts.search`                                                                   | The search's width                                                                                                                    |
| `parts.preset`                                                                   | Spacing of presets                                                                                                                    |
| `parts.chips`, `parts.chip`                                                      | The list and its items                                                                                                                |
| `parts.add`, `parts.count`, `parts.clear`, `parts.extra`                         | The trailing controls                                                                                                                 |
| `parts.editor`, `parts.editorField`, `parts.editorOperator`, `parts.editorValue` | The stack of the editor's controls and its width: `--ui-filter-bar-editor-width` beside its anchor, the sheet's on a compact viewport |
| `parts.editorFooter`                                                             | The actions row                                                                                                                       |

**Component tokens**: `--ui-filter-bar-gap`,
`--ui-filter-bar-search-width`, `--ui-filter-bar-editor-width`.

Tags, buttons, selects and inputs are styled by their own recipes.

## Configuration

- `defaults.FilterBar` — default props.
- **Labels** (`labels.filterBar`):

  | Key                 | Default                                                                                        |
  | ------------------- | ---------------------------------------------------------------------------------------------- |
  | `label`             | `"Filters"`                                                                                    |
  | `search`            | `"Search"`                                                                                     |
  | `conditions`        | `"Active filters"`                                                                             |
  | `add`               | `"Filter"`                                                                                     |
  | `addTitle`          | `"Add filter"`                                                                                 |
  | `editTitle`         | `"Edit filter"`                                                                                |
  | `field`             | `"Field"`                                                                                      |
  | `operator`          | `"Condition"`                                                                                  |
  | `value`             | `"Value"`                                                                                      |
  | `apply`             | `"Apply"`                                                                                      |
  | `cancel`            | `"Cancel"`                                                                                     |
  | `clear`             | `"Clear filters"`                                                                              |
  | `custom`            | `"Custom filter"`                                                                              |
  | `true`, `false`     | `"Yes"`, `"No"`                                                                                |
  | `missingValue`      | `"Enter a value"`                                                                              |
  | `issue`             | `(issue) => "Not a valid value"`; receives the engine's issue, so a project can word each code |
  | `operators`         | One text per `OperatorName`, below                                                             |
  | `operatorsForDates` | Overrides for fields of kind `date`, below                                                     |

  | Operator     | `operators`              | `operatorsForDates` |
  | ------------ | ------------------------ | ------------------- |
  | `eq`         | "is"                     | "is on"             |
  | `ne`         | "is not"                 | "is not on"         |
  | `gt`         | "is more than"           | "is after"          |
  | `gte`        | "is at least"            | "is on or after"    |
  | `lt`         | "is less than"           | "is before"         |
  | `lte`        | "is at most"             | "is on or before"   |
  | `in`         | "is one of"              | —                   |
  | `notIn`      | "is none of"             | —                   |
  | `contains`   | "contains"               | —                   |
  | `startsWith` | "starts with"            | —                   |
  | `endsWith`   | "ends with"              | —                   |
  | `like`       | "matches"                | —                   |
  | `ilike`      | "matches, ignoring case" | —                   |
  | `isNull`     | "is empty"               | —                   |
  | `isNotNull`  | "is not empty"           | —                   |

  The engine's exported `operatorNames` is used in a type test that fails
  when an operator has no label.

  `labels.filterBar.search` is also the label and placeholder of a search
  field made with [`queryState.search()`](../state.md#driving-a-search-field).

- **Icons**: `filter` (added by this package; a funnel) on the Add
  button. `search` and `close` come with `SearchInput` and `Tag`.
- The remove button of a chip uses core's `labels.tag.remove`.

## Usage sketches

```svelte
<script lang="ts">
  const list = createQueryState({
    definition: productQuery,
    searchFields: ["name", "sku"],
    presets: [
      { key: "archived", label: "Show archived", off: { archived: { eq: false } } },
      {
        type: "select",
        key: "stock",
        label: "Stock",
        options: [
          { value: "all", label: "All" },
          { value: "low", label: "Low", where: { stock: { lt: 10 } } },
          { value: "out", label: "Out", where: { stock: { eq: 0 } } },
        ],
      },
    ],
  });
</script>

<FilterBar
  queryState={list}
  fieldLabels={{ name: "Name", sku: "SKU", price: "Price", supplierName: "Supplier" }}
  formatValue={(field, value) => (field === "price" ? formatPrice(value as number) : String(value))}
/>
```

```svelte
<!-- Only some fields, in a chosen order -->
<FilterBar queryState={orders} fields={["status", "customer", "placedAt"]} />
```

```svelte
<!-- The search lives in the page header; the bar leaves it out -->
<SearchInput {...list.search()} />
…
<FilterBar queryState={list} search={false} />
```

```svelte
<!-- Extra controls at the end of the bar -->
<FilterBar queryState={list}>
  <Button icon={DownloadIcon} onclick={exportRows}>Export</Button>
</FilterBar>
```

## Decisions

- **It takes a query state, not a definition and a value.** The first v1
  draft gave the bar `definition` and a bindable `queryValue`, the same
  two props a table had, and connected the two by binding one variable.
  With the table out of it (decided 2026-12-01;
  [D28](../../README.md#decisions-so-far)), the value needs one owner:
  the [state](../state.md#decisions). The bar is a view of it.
- **The prop is `queryState`, not `state`.** In a Svelte 5 component a
  binding named `state` conflicts with the `$state` rune: the compiler
  then reads `$state(…)` as a store subscription. A prop called `state`
  would force the component to alias it, and would break every `$state`
  in a page that wrote `const state = createQueryState(…)` to use the
  shorthand `{state}`. The sketches name the variable after the list
  (`list`, `orders`) for the same reason.
- **Presets and search fields are the state's, not the bar's.** The
  starting value depends on the presets, and a search field elsewhere on
  the page must be the same search. v0 and the first draft had both as
  props of the bar.
- **Built from core controls and the engine's metadata.** v0 reached into
  the definition's valibot schema to find a closed set of values and
  imported valibot to validate a draft. `allowedValues` and
  `validateCondition` replace both; this package does not depend on
  valibot.
- **Chips are core `Tag`s**, in the pressable, removable form. A tag is
  "something the user chose and can take away", which is what a condition
  is; pressing it to edit is the one thing a filter chip adds. v0 styled
  its own. The bar has no chip button part: the button is the tag's.
- **A blank operand is the bar's to reject.** For the engine an empty
  string is a value like any other. For a person filling in a filter
  editor it is a field left empty.
- **The label key is `operatorsForDates`,** not `dateOperators`, which is
  the name of an export of the engine with another meaning.
- **Floating labels in the editor, a start label on select presets, a
  hidden label on the search.** Each is the densest placement that still
  shows the name where it is needed; see [Labels](#labels). The editor's
  default matches a table's row editors, which use floating labels (D20).
- **Toggle presets are core `ToggleButton`s and free lists are core
  `TagsInput`s**, both in core 1.0 (D19).
- **`Enter` applies only where typing is the point.** In a chooser `Enter`
  already means "open" or "choose"; taking it over would break the
  control. In a `TagsInput` it adds the draft first, since a half-typed
  value silently dropped on apply would be worse than a second press.
- **A disabled bar gives its chips no `onclick`.** Core's `Tag` is
  pressable only when it is given one, so leaving it out is the simplest
  way to make a disabled chip inert.
- **No required markers in the editor.** Everything in it is required.
- **Operators are words.** v0 used symbols (`=`, `≥`) in chips. Words
  read correctly aloud and need no legend; a project that wants symbols
  sets them in config.
- **Separate operator wording for dates.** "Due is after 1 March" reads
  better than "Due is more than 1 March", and costs one small label map.
- **`fieldLabels`, not `labels`.** `labels` means built-in strings from
  config everywhere else.
- **Clear returns to the filter the view started with.** That resets
  presets and removes what the user added, and keeps a condition the view
  was opened with. It is one definition, shared with the state's
  `filtered`, so the button is shown exactly while pressing it would
  change something.
- **The editor opens on the Add button and returns focus there,** so
  adding several conditions is press, type, `Enter`, repeated.
- **No collapse into a single button on small screens** in 1.0. Wrapping
  keeps every control one press away.
- **No callbacks of its own.** The state reports every change with its
  reason; a second report from the bar would be the same event twice.
- Carried over from v0: one single-panel editor (field, operator, value)
  instead of a wizard; the editor is rendered only while open (closed
  popovers that rendered their content produced duplicate labelled
  controls); number operands are kept as numbers end to end.

- **Built 2026-12-08, and corrected where building showed the spec
  wrong or silent:**
  - **A popover for each chip and one for Add, with one open at a time.**
    A core `Popover` is anchored to its trigger and gives it the trigger
    attributes; one popover for the whole bar would have been anchored and
    named by hand. The bar holds which is open, and the editor inside is
    rendered only then, with a draft of its own.
  - **`formatValue` may answer nothing**, and the bar then words the value
    itself. A page that formats one field had to repeat the bar's wording
    for every other.
  - **A box around each preset** is the `preset` part, whichever control
    the preset is. The control keeps its own `data-ui`.
  - **The count is hidden from assistive technology.** In the button's
    name it made the button "Filter 2"; the list of chips says how many
    there are.
  - **`Enter` is heard on the box around the value control,** not in an
    `onkeydown` handed to it: the value control is one of nine, and each
    would have had to hand the handler on. Core exports `commitsWithEnter`
    for it. A listener further out runs after the control's own, which is
    what lets a `TagsInput` make its tag first.
  - **`form=""` on the date picker.** Its segments call the form's submit
    themselves, and nothing the bar listens with comes before that.
  - **Tags of a number field are numbers.** A `TagsInput` holds text. The
    bar reads each tag as the locale writes a number, and separates tags
    with `;` where the locale's decimal sign is the comma.
  - **As a sheet the editor starts in no text field.** Which presentation
    it opened in is asked of the page (`data-presentation` of the surface):
    the viewport's reactive state follows a media query's event and is a
    moment behind the popover's own decision in Chromium.
  - **In a sheet the editor is as wide as the sheet.** Its token is its
    width beside an anchor.
  - **A new condition starts with its field's first operator.** The spec
    said so and the first build started with `eq`, which a text field
    need not grant first.
  - **In core, the body of a popover leaves a focus ring its room.** The
    body scrolls, so it clips, and a control that fills it lost the ring
    at its sides. See the [popover](../../core/components/popover.md#decisions).
  - **Checked beyond the tests:** the playground's `/filter-bar` in the
    three browsers, with the server's markup alone, at a desk and at the
    width of a phone under a finger.
  - **Checked on GitHub (2026-12-08), on tries of the committed tree:**
    Safari in the iOS Simulator (`src/ios/filter-bar.ts` of `apps/checks`),
    and NVDA with Chromium, NVDA with Firefox and VoiceOver with WebKit
    (`src/spoken/filter-journeys.ts`).
    - On the phone a finger on Filter opens the editor as a sheet, 368 of
      the screen's 402 points wide, with the focus on the field's select
      and no keyboard. A finger on the value brings the keyboard, and the
      value stands above it. A finger on Apply leaves the chip, three of
      the six rows, no keyboard and the focus on Filter; a finger on the
      chip's remove button takes the condition away, and the focus is on
      Filter again.
    - NVDA says "Filter, button, collapsed, opens dialog" of the button,
      "Add filter, dialog" and "Customer, edit" as the editor opens,
      "Active filters, list, with 1 item, Remove Customer contains aff,
      button" of a chip's remove button, and "Edit filter, dialog" with
      "Field, combo box, Customer" for a chip that a key opened. After
      `Backspace` on a chip the focus is on Filter, and what is said
      before it is the page of the table's pagination. Nothing of the bar
      is "clickable".
    - VoiceOver says "Filter dialog pop up button" of the button,
      "Customer edit text" in "Add filter web dialog", "Remove Customer
      contains aff button list Active filters 1 item" and "Edit filter web
      dialog" with the field's combo box.
    - As the focus lands on Filter after a condition was applied or taken
      away, the table under the bar says its page in the same moment.
      VoiceOver's log held the button and the page after an apply three
      times of five and the page alone twice, and after `Backspace` on a
      chip the page alone, three times of three. Its cursor was on Filter
      every time. Whether it says the button before the page there or
      cuts it short for the page is not in its log, which is asked for
      the last phrase a moment after the key: the journeys are held to
      the cursor at those two keys (`beside` in `src/spoken/journey.ts`).
      See QU11.

## Acceptance checklist

- [x] Fields, operators and value controls come from the state's
      definition alone; a definition given as plain `QueryMetadata` works.
- [x] `fields` restricts and orders the offered fields; `fieldLabels` and
      `formatValue` are used in the editor and in chips.
- [x] Each row of [the value control](#the-value-control) table renders
      that control and produces an operand of the right type.
- [x] Applying rejects a blank operand with `missingValue` before
      validating, then validates through the state; an invalid draft
      writes nothing and shows a message at the value control.
- [x] Adding, editing and removing a condition each change the state's
      filter once and leave its order and page size alone.
- [x] Two conditions on one field are two chips and both survive.
- [x] A value set from outside shows its chips, search text and preset
      states; a group the bar cannot edit shows as a removable custom
      chip.
- [x] The search follows the state's rules; `search={false}` leaves it
      out, and a `SearchInput` with `queryState.search()` elsewhere shows the
      same text.
- [x] Toggle and select presets set the state's presets and show its
      preset states.
- [x] Clear is shown while the state is filtered and returns it to the
      starting filter in one change; a condition from `initialValue`
      stays, and the button is gone afterwards.
- [x] `Enter` applies from a text, number or date-segment value control,
      and from a `TagsInput` only when its input is empty; in a chooser it
      does not apply.
- [x] Focus after removal and after closing the editor is as specified.
- [x] The key table holds, including `Delete` on a chip and `Enter` not
      submitting a surrounding form, from the search and from the
      editor's value control.
- [x] A chip is a core `Tag`: its label button opens the editor and
      carries the popover's trigger attributes; its remove button is
      named by `Tag`.
- [x] On a compact viewport the editor and the popups inside it are
      sheets.
      _Tested with the editor and a select inside it, at the width of a
      phone in the three browsers. Not seen on a phone yet._
- [x] Label placements are as in [Labels](#labels); the editor shows no
      required markers; `editorLabelPlacement` changes the editor only.
- [x] `disabled` disables every control and closes an open editor; a
      disabled chip has no label button and a disabled remove button.
- [x] Every string comes from `labels.filterBar`; every operator has a
      label, checked by a type test.
- [x] Nothing is written at mount or during server rendering; hydrates
      without warnings.
      _The first is tested; hydration is checked against the playground in
      the three browsers._
- [x] The package does not import valibot or `@privaty/ui-tables`.

## Open questions

| #    | Question                                                                                                                                                  | Leaning                                                                                                                                                                                         |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| QU8  | Should the bar collapse into one "Filters" button that opens a sheet when its container is narrow?                                                        | Not in 1.0. Wrapping works; collapse needs a second layout of every part. Tier 1.x.                                                                                                             |
| QU9  | Should a select preset with few options be a `SegmentedControl` instead of a `Select`?                                                                    | No automatic switch. A `Select` is the same height for any number of options; add a `display` member to the preset if a project wants segments.                                                 |
| QU10 | Should the editor handle `or` and `not` groups, as a nested group builder?                                                                                | Later, together with the engine's structured view of such filters ([QY14](../../query/ui-integration.md#open-questions)). Until then they show as custom chips.                                 |
| QU11 | Under VoiceOver, is the Filter button said as the focus lands on it after a chip was taken away, or cut short for the page the table says in that moment? | Listen on a Mac before anything is changed. NVDA says both. If VoiceOver drops the button, the table's announcement is what gives way: it would be said a moment later, in core's `Pagination`. |
