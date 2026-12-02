# CheckboxGroup

Status: Approved · Tier 1.0 · Phase 2 · v0: new

## Purpose

Choose any number of options from a short list that is fully visible. The
group holds one value: the list of chosen options.

Use something else when:

| Need                                           | Use                                           |
| ---------------------------------------------- | --------------------------------------------- |
| One yes-or-no choice                           | [`Checkbox`](./checkbox.md)                   |
| Exactly one option                             | [`RadioGroup`](./radio-group.md)              |
| Many options, or little room                   | `MultiSelect`                                 |
| Unrelated checkboxes that share only a heading | `Checkbox`es in a [`Fieldset`](./fieldset.md) |

## Anatomy

`CheckboxGroup` is a group field
([field engine](../engines/field.md#groups)): the root is the group
element and the label names the group. It has the field parts
(`field.label`, `field.marker`, `field.error`, `field.description`) plus:

| Part             | `data-ui`                         | Element                   | Notes                                                  |
| ---------------- | --------------------------------- | ------------------------- | ------------------------------------------------------ |
| Root             | `checkbox-group`                  | group element             | The target element. Takes `class`.                     |
| Control          | `checkbox-group.control`          | `<div>`                   | Holds the items.                                       |
| Group            | `checkbox-group.group`            | `<div>`                   | One per option group.                                  |
| Group label      | `checkbox-group.group-label`      | `<div>`                   |                                                        |
| Item             | `checkbox-group.item`             | `<label>`                 | One option: box and text. The whole item is pressable. |
| Input            | `checkbox-group.input`            | `<input type="checkbox">` | Invisible, one per item.                               |
| Box              | `checkbox-group.box`              | `<span>`                  | The drawn box.                                         |
| Indicator        | `checkbox-group.indicator`        | icon                      | The check mark.                                        |
| Item icon        | `checkbox-group.item-icon`        | icon                      | The option's `icon`, between the box and the label.    |
| Item label       | `checkbox-group.item-label`       | `<span>`                  | The option's `label`.                                  |
| Item description | `checkbox-group.item-description` | `<span>`                  | The option's `description`.                            |
| Form inputs      | —                                 | `<input hidden>`          | One per entry of `value`, when `name` is given.        |

## API

### Types

`OptionValue`, `OptionItem` and `OptionGroup` come from the
[option contract](../../conventions.md#9-the-option-contract).
`CheckboxGroup` is generic over the value type `V` and the option type `O`.

### Props

Rest props go to the root group element.

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `class`, `classes`, `ref`.

`labelPlacement`: a group control. The default comes from config;
`floating` renders as `top`.

Not taken: `placeholder`, `icon`, `leading`, `trailing`.

**Its own:**

| Prop           | Type                                                                                                                                                                           | Default       | Notes                                                              |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- | ------------------------------------------------------------------ |
| `options`      | `readonly (V \| O \| OptionGroup<V \| O>)[]`                                                                                                                                   | required      | Option contract.                                                   |
| `value`        | `V[]`                                                                                                                                                                          | `[]`          | Bindable. The chosen options' values. `undefined` is read as `[]`. |
| `defaultValue` | `V[]`                                                                                                                                                                          | initial value | Reset target.                                                      |
| `orientation`  | `Orientation`                                                                                                                                                                  | `"vertical"`  | A column, or a row that wraps.                                     |
| `classes`      | field parts (`label`, `marker`, `description`, `error`) plus `control`, `group`, `groupLabel`, `item`, `input`, `box`, `indicator`, `itemIcon`, `itemLabel`, `itemDescription` | —             |                                                                    |
| `ref`          | `HTMLElement \| null`                                                                                                                                                          | `null`        | Bindable. The group element.                                       |

### Snippets

| Snippet  | Argument                         | Replaces                                                          |
| -------- | -------------------------------- | ----------------------------------------------------------------- |
| `option` | `{ option, selected, disabled }` | The content beside the box. The item, its input and its box stay. |

Most groups need no snippet: an option's `label`, `description` and `icon`
are rendered by default.

### Callbacks

| Callback        | Arguments                      | Notes                                                    |
| --------------- | ------------------------------ | -------------------------------------------------------- |
| `onvaluechange` | `(value, { option, checked })` | `option` is the one toggled; `checked` is its new state. |
| `onvaluecommit` | `(value, { option, checked })` | Fires together with the change.                          |

### Exported methods

| Method    | Notes                                                            |
| --------- | ---------------------------------------------------------------- |
| `focus()` | Focuses the first checked option, or else the first enabled one. |

## Behavior

### Choosing

- Pressing an item, or `Space` on its checkbox, adds its value to `value`
  or removes it.
- `value` lists the chosen values in the order of `options`, whatever
  order they were chosen in.
- A value in `value` that matches no option is kept and never dropped; it
  is listed after the ones that match.
- When a consumer's function binding refuses a toggle, the native checkbox
  has already flipped; the group writes its checked state back from
  `value`, so what is shown always matches the prop.
- Options are normalized by the
  [collection engine](../engines/collection.md#items): bare values, objects
  and groups are all accepted; duplicate values warn in development.

### Layout

- `vertical`: one item per line.
- `horizontal`: items in a row that wraps. Each item keeps its box and text
  together.
- Grouped options appear under their group's label.
- An option's `icon` is shown between the box and its label; its
  `description` under the label.

### States

- `disabled` (the group): no option is focusable or pressable; nothing is
  submitted.
- A disabled **option**: dimmed, cannot be toggled, announced as disabled.
  It stays focusable and, if its value is in `value`, it is still
  submitted, so what is submitted always equals `value`.
- `readonly`: every option is focusable, none can be toggled, checked ones
  are submitted.
- `invalid`: every box takes the invalid style; the error is shown once,
  under the group.
- `required`: at least one option must be chosen for the group to be
  valid. Marked and announced by the component, enforced by validation.

### Small screens and touch

Each item's hit area is the whole item, at least 44 px tall on coarse
pointers. A horizontal group wraps instead of scrolling.

## Keyboard

| Key                | Action                                                         |
| ------------------ | -------------------------------------------------------------- |
| `Tab`, `Shift+Tab` | Moves to the next or previous checkbox, then out of the group. |
| `Space`            | Toggles the focused checkbox.                                  |

Every checkbox is its own tab stop. There is no arrow-key navigation, as
with native checkboxes
([collection engine](../engines/collection.md#navigation)).

## Accessibility

- The root is a group named by the label and described by the error and
  then the description, so they are read when focus enters the group.
- Each item is a native checkbox. Its name is its label part only
  (`aria-labelledby`), and its description is the description part
  (`aria-describedby`): the `<label>` wraps both, and without this the
  description would be read as part of the name and again as the
  description.
- The group's error is also linked to each checkbox, because a description
  on the group is not read reliably when focus lands on a checkbox
  ([field engine](../engines/field.md#groups)).
- `aria-invalid` is set on each checkbox. A disabled option has
  `aria-disabled`; a read-only group sets `aria-readonly` on each checkbox.
- The group role does not support `aria-required`. For a required group
  the visually hidden text `labels.field.requiredText` is added to the
  group's name, in addition to the visible marker, as the
  [field engine](../engines/field.md#marker) defines for every such role.
- Group labels name nested groups.
- Drawn boxes and icons are hidden from assistive technology.

## Forms

- With a `name`, the group renders one hidden input per entry of `value`,
  each carrying that `name` and the value as a string (`String(value)`).
  The visible checkboxes have no `name`, so what is submitted always
  equals `value`: a disabled option that is checked and a value that
  matches no option are both submitted
  ([field engine](../engines/field.md#form-participation)).
- `FormData.getAll(name)` returns the values in the order of `value`. With
  nothing chosen, nothing is submitted.
- `disabled` removes the whole group from the submission; `readonly` does
  not.
- A form reset returns `value` to `defaultValue`, or to the value it
  mounted with.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: the [field attributes](../engines/field.md#attributes) and
`data-orientation`; `data-filled` while anything is chosen. Items are
styled from their input's native state.

**Recipe** (`recipes.checkboxGroup`): `base`;
`orientations.horizontal` / `vertical`; `sizes.sm` / `md` / `lg`; and
`parts.control`, `parts.group`, `parts.groupLabel`, `parts.item`,
`parts.input`, `parts.itemIcon`, `parts.itemLabel`,
`parts.itemDescription`.

Shared recipes: `field` for the label, marker and messages. The `box` and
`indicator` parts are drawn with
[`recipes.checkbox`](./checkbox.md#styling-hooks).

**Component tokens**: `--ui-checkbox-group-gap` (space between items).

## Configuration

- `defaults.CheckboxGroup` — default props.
- Labels: none of its own. Uses the shared `labels.field.requiredText`.
- Icons: `check`.

## Usage sketches

```svelte
<CheckboxGroup
  label="Notify me about"
  options={["Comments", "Mentions", "Releases"]}
  bind:value={topics}
  name="topics"
/>

<CheckboxGroup
  label="Permissions"
  options={toOptions(permissions, {
    value: "id",
    label: "name",
    description: "summary",
  })}
  bind:value={granted}
  orientation="horizontal"
  error={errors.permissions}
/>
```

```svelte
<!-- Custom content beside the box, inline -->
<CheckboxGroup label="Plans" options={plans} bind:value={chosen}>
  {#snippet option({ option })}
    {option.label} <Badge>{option.price}</Badge>
  {/snippet}
</CheckboxGroup>

<!-- The same, as an attribute -->
<CheckboxGroup label="Plans" options={plans} bind:value={chosen} option={planOption} />
```

## Decisions

- **Driven by `options`, not by child `Checkbox`es.** The group has one
  array value; data in, array out is the common case and needs no context
  wiring (D2).
- **`value` follows option order**, as the
  [collection engine](../engines/collection.md#selection) sets for
  selections shown in place. The boxes have a fixed visible order, the
  submission follows it, and an order-stable array is easier to compare.
- **Hidden inputs submit, not the checkboxes.** Naming the native
  checkboxes would drop a checked but disabled option and any value without
  an option, so the submission could disagree with `value`.
- **A disabled option stays focusable and is still submitted.** It is
  marked `aria-disabled`, not natively disabled, so it remains reachable
  and readable.
- **No arrow keys.** A checkbox group is a set of independent boxes; the
  ARIA practices and native behavior both keep each one a tab stop.
- **No "select all".** It is a `Checkbox` with `indeterminate` next to the
  group, wired by the consumer, because what "all" means differs.
- **Required is spoken in the name.** The group role has no required
  state.

## Acceptance checklist

- [ ] Renders the group, its label, items, error and description per the
      field contract; the `id` lands on the group element.
- [ ] Options as bare values, objects and groups all render; `value` is
      typed from the options.
- [ ] `bind:value` works both ways, including from `undefined`; `value`
      stays in option order; unknown values are kept.
- [ ] `onvaluechange` and `onvaluecommit` fire together for user toggles,
      with the toggled option and its new state.
- [ ] Each checkbox is a tab stop; `Space` toggles; arrows do nothing.
- [ ] Group `disabled`, option `disabled` and `readonly` behave as
      specified, including what is submitted.
- [ ] Submits one hidden entry per value in `value`, including a checked
      disabled option and a value with no option; nothing when empty; the
      checkboxes themselves submit nothing; form reset restores the reset
      target.
- [ ] Each checkbox is announced with its label as name and its
      description as description, once each; an invalid checkbox announces
      the group's error.
- [ ] A toggle refused by a function binding leaves the box as it was.
- [ ] The group's name, description and error are announced on entry; a
      required group is announced as required.
- [ ] `orientation` in both values; a horizontal group wraps.
- [ ] Each label placement; `floating` renders as `top`.
- [ ] Boxes match `Checkbox` at each size.
- [ ] The `option` snippet works inline and as an attribute.
- [ ] Server-renders with its value; hydrates without warnings.

## Open questions

| #   | Question                                                                              | Leaning                                                                    |
| --- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| CG1 | Should the group enforce a maximum number of choices (disable the rest at the limit)? | Not in 1.0. It is validation; disabling boxes without saying why confuses. |
