# RadioGroup

Status: Approved · Tier 1.0 · Phase 2 · v0: new

## Purpose

Choose exactly one option from a short list that is fully visible, so the
alternatives can be compared before choosing.

Use something else when:

| Need                                                  | Use                                                  |
| ----------------------------------------------------- | ---------------------------------------------------- |
| More than about five options, or little room          | `Select`                                             |
| Two to five short options shown as one joined control | `SegmentedControl`                                   |
| Any number of options                                 | [`CheckboxGroup`](./checkbox-group.md)               |
| One yes-or-no choice                                  | [`Checkbox`](./checkbox.md), [`Switch`](./switch.md) |
| Switching between views                               | `Tabs`                                               |

## Anatomy

`RadioGroup` is a group field
([field engine](../engines/field.md#groups)): the root is the group
element and the label names the group. It has the field parts
(`field.label`, `field.marker`, `field.error`, `field.description`) plus:

| Part             | `data-ui`                      | Element                | Notes                                                    |
| ---------------- | ------------------------------ | ---------------------- | -------------------------------------------------------- |
| Root             | `radio-group`                  | group element          | The target element. Takes `class`.                       |
| Control          | `radio-group.control`          | `<div>`                | Holds the items.                                         |
| Group            | `radio-group.group`            | `<div>`                | One per option group.                                    |
| Group label      | `radio-group.group-label`      | `<div>`                |                                                          |
| Item             | `radio-group.item`             | `<label>`              | One option: radio and text. The whole item is pressable. |
| Input            | `radio-group.input`            | `<input type="radio">` | Invisible, one per item.                                 |
| Radio            | `radio-group.radio`            | `<span>`               | The drawn circle.                                        |
| Indicator        | `radio-group.indicator`        | `<span>`               | The dot of the chosen option.                            |
| Item icon        | `radio-group.item-icon`        | icon                   | The option's `icon`, between the radio and the label.    |
| Item label       | `radio-group.item-label`       | `<span>`               | The option's `label`.                                    |
| Item description | `radio-group.item-description` | `<span>`               | The option's `description`.                              |
| Form input       | —                              | `<input hidden>`       | Only with a `name`. Carries the value.                   |

There is no standalone `Radio` component: one radio button on its own has
no use.

## API

### Types

`OptionValue`, `OptionItem` and `OptionGroup` come from the
[option contract](../../conventions.md#9-the-option-contract). `RadioGroup`
is generic over the value type `V` and the option type `O`.

### Props

Rest props go to the root group element.

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `class`, `classes`, `ref`.

`labelPlacement`: a group control. The default comes from config;
`floating` renders as `top`.

Not taken: `placeholder`, `icon`, `leading`, `trailing`.

**Its own:**

| Prop           | Type                                                                                                                                                                             | Default       | Notes                                                                |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | -------------------------------------------------------------------- |
| `options`      | `readonly (V \| O \| OptionGroup<V \| O>)[]`                                                                                                                                     | required      | Option contract.                                                     |
| `value`        | `V \| null`                                                                                                                                                                      | `null`        | Bindable. `null` is "nothing chosen". `undefined` is read as `null`. |
| `defaultValue` | `V \| null`                                                                                                                                                                      | initial value | Reset target.                                                        |
| `orientation`  | `Orientation`                                                                                                                                                                    | `"vertical"`  | A column, or a row that wraps.                                       |
| `classes`      | field parts (`label`, `marker`, `description`, `error`) plus `control`, `group`, `groupLabel`, `item`, `input`, `radio`, `indicator`, `itemIcon`, `itemLabel`, `itemDescription` | —             |                                                                      |
| `ref`          | `HTMLElement \| null`                                                                                                                                                            | `null`        | Bindable. The group element.                                         |

### Snippets

| Snippet  | Argument                         | Replaces                                                              |
| -------- | -------------------------------- | --------------------------------------------------------------------- |
| `option` | `{ option, selected, disabled }` | The content beside the radio. The item, its input and its radio stay. |

Most groups need no snippet: an option's `label`, `description` and `icon`
are rendered by default.

### Callbacks

| Callback        | Arguments             | Notes                           |
| --------------- | --------------------- | ------------------------------- |
| `onvaluechange` | `(value, { option })` | `option` is the one chosen.     |
| `onvaluecommit` | `(value, { option })` | Fires together with the change. |

### Exported methods

| Method    | Notes                                                     |
| --------- | --------------------------------------------------------- |
| `focus()` | Focuses the chosen option, or else the first enabled one. |

## Behavior

### Choosing

- Pressing an item chooses it. Pressing the chosen item does nothing.
- With the keyboard, moving to an option chooses it (selection follows
  focus).
- A choice cannot be undone by the user; there is always a chosen option
  once one has been made. To offer "none", add an option for it.
- `value` may start as `null`: no option is chosen and none is marked.
- A `value` that matches no option is kept, and nothing is shown as
  chosen, until a matching option appears.
- When a consumer's function binding refuses a choice, the native radio
  has already checked itself; the group writes the checked state of every
  radio back from `value`, so what is shown always matches the prop.
- Options are normalized by the
  [collection engine](../engines/collection.md#items); duplicate values
  warn in development.

### Layout

- `vertical`: one item per line.
- `horizontal`: items in a row that wraps.
- Grouped options appear under their group's label.
- An option's `icon` is shown between the radio and its label; its
  `description` under the label.

### States

- `disabled` (the group): nothing is focusable or pressable; nothing is
  submitted.
- A disabled **option**: dimmed, cannot be chosen, skipped by the arrow
  keys, announced as disabled. If it is the current `value` (set from
  code), it is shown chosen and is submitted.
- `readonly`: the group is focusable and the arrow keys move focus between
  options without choosing; pressing does nothing; the value is submitted.
- `invalid`: every radio takes the invalid style; the error is shown once,
  under the group.

### Small screens and touch

Each item's hit area is the whole item, at least 44 px tall on coarse
pointers. A horizontal group wraps instead of scrolling.

## Keyboard

Follows the ARIA radio group pattern. The group is one tab stop
([collection engine](../engines/collection.md#navigation): roving tab stop,
selection follows focus, wraps).

| Key                       | Action                                                                                        |
| ------------------------- | --------------------------------------------------------------------------------------------- |
| `Tab`                     | Into the group: to the chosen option, or the first enabled one when none is chosen. Then out. |
| `Shift+Tab`               | Into the group: to the chosen option, or the last enabled one when none is chosen. Then out.  |
| `ArrowDown`, `ArrowRight` | Moves to the next enabled option and chooses it. Wraps from last to first.                    |
| `ArrowUp`, `ArrowLeft`    | Moves to the previous enabled option and chooses it. Wraps from first to last.                |
| `Home`, `End`             | Moves to the first or last enabled option and chooses it.                                     |
| `Space`                   | Chooses the focused option, if it is not already chosen.                                      |

- All four arrow keys work in both orientations, as the pattern specifies.
- Tabbing into a group with nothing chosen does not choose anything.
- There is no typeahead.

## Accessibility

- The root has `role="radiogroup"`, is named by the label and described by
  the error and then the description. `aria-required`, `aria-invalid` and
  `aria-readonly` are set on it.
- Each item is a native radio. Its name is its label part only
  (`aria-labelledby`), and its description is the description part
  (`aria-describedby`): the `<label>` wraps both, and without this the
  description would be read as part of the name and again as the
  description. A disabled option has `aria-disabled`.
- The group's error is also linked to each radio, because a description
  on the group is not read reliably when focus lands on a radio
  ([field engine](../engines/field.md#groups)).
- Group labels name nested groups.
- **To verify when building**: that native radios without a shared `name`,
  inside a `radiogroup`, are still announced with their position ("2 of
  3") in each supported screen reader. If one does not, the radios get
  `aria-posinset` and `aria-setsize`, or a `name` that is kept out of the
  submission.
- Drawn radios are hidden from assistive technology.
- State is not shown by color alone: the dot is a shape, and the circle
  keeps a visible boundary in forced-colors mode.

## Forms

- With a `name`, one hidden input carries `String(value)`, or an empty
  string while `value` is `null`, so the field is always present in the
  submission and what is submitted always equals `value`
  ([field engine](../engines/field.md#form-participation)). That holds
  for a disabled option that is the current value and for a value that
  matches no option.
- The radios themselves carry no `name` and submit nothing.
- `disabled` removes the group from the submission; `readonly` does not.
- A form reset returns `value` to `defaultValue`, or to the value it
  mounted with, which may be `null`.
- `required` sets `aria-required` and the marker. A required group with
  nothing chosen is reported through `error`; no browser bubble is shown.
- Choosing, mutual exclusion and arrow-key movement are the library's,
  not the browser's name-based grouping, so the group works the same with
  and without a `name`.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: the [field attributes](../engines/field.md#attributes) and
`data-orientation`; `data-filled` while an option is chosen. Items are
styled from their input's native state.

**Recipe** (`recipes.radioGroup`): `base`;
`orientations.horizontal` / `vertical`; `sizes.sm` / `md` / `lg`; and
`parts.control`, `parts.group`, `parts.groupLabel`, `parts.item`,
`parts.input`, `parts.radio`, `parts.indicator`, `parts.itemIcon`,
`parts.itemLabel`, `parts.itemDescription`.

Shared recipes: `field` for the label, marker and messages.

**Component tokens**: `--ui-radio-size` (the circle's diameter; defaults to
the current control icon size), `--ui-radio-group-gap` (space between
items).

## Configuration

- `defaults.RadioGroup` — default props.
- Labels: none.
- Icons: none. The dot is drawn, not an icon.

## Usage sketches

```svelte
<RadioGroup
  label="Delivery"
  options={[
    { value: "standard", label: "Standard", description: "3 to 5 days" },
    { value: "express", label: "Express", description: "Next day" },
  ]}
  bind:value={delivery}
  name="delivery"
  required
/>

<RadioGroup label="Size" options={["S", "M", "L"]} bind:value={size} orientation="horizontal" />
```

```svelte
<!-- Custom content beside the radio, inline -->
<RadioGroup label="Plan" options={plans} bind:value={plan}>
  {#snippet option({ option, checked })}
    <strong>{option.label}</strong>
    {option.price}
    {#if checked}<Badge tone="accent">Current</Badge>{/if}
  {/snippet}
</RadioGroup>

<!-- The same, as an attribute -->
<RadioGroup label="Plan" options={plans} bind:value={plan} option={planOption} />
```

## Decisions

- **Driven by `options`; no `Radio` component.** A radio group is a list of
  choices with one value, the same shape as a `Select`. Taking the same
  `options` makes the two interchangeable when a list outgrows the page
  (D2).
- **Native radios underneath**, for the role, the checked state and label
  behavior. Movement and choosing come from the collection engine so
  disabled options, wrapping and read-only behave as specified in every
  browser.
- **Selection follows focus.** The ARIA pattern and native radios both do
  this.
- **`null` when nothing is chosen** (D14).
- **A hidden input submits, not the radios.** Native radios submit nothing
  when none is checked, nothing for a value without an option, and nothing
  for a disabled one. `RadioGroup` is a single-value control like
  `Select`, and the two send the same thing for the same state:
  `String(value)`, or an empty string.
- **A disabled option uses `aria-disabled`, not the native attribute**, so
  it stays in the accessibility tree and can be the displayed value.
- **No way to clear.** That is what a radio group means. A "none" option
  is explicit and visible.

## Acceptance checklist

- [ ] Renders the group, its label, items, error and description per the
      field contract; the `id` lands on the group element.
- [ ] Options as bare values, objects and groups all render; `value` is
      typed from the options.
- [ ] `bind:value` works both ways, including from `undefined`; `null`
      shows nothing chosen; an unknown value is kept.
- [ ] Every row of the key table, in both orientations.
- [ ] One tab stop; tabbing in with nothing chosen chooses nothing.
- [ ] `onvaluechange` and `onvaluecommit` fire together, for user choices
      only, with the chosen option.
- [ ] Group `disabled`, option `disabled` and `readonly` behave as
      specified; disabled options are skipped by arrows.
- [ ] Submits `String(value)` through the hidden input in every state: a
      chosen option, a disabled chosen option, a value with no option, and
      an empty string while nothing is chosen; the radios submit nothing;
      form reset restores the reset target.
- [ ] Each radio is announced with its label as name, its description as
      description, and its position in the group ("2 of 3"), although the
      radios share no `name`.
- [ ] A choice refused by a function binding leaves the previous option
      shown as chosen.
- [ ] `role="radiogroup"` with name, description, required, invalid and
      read-only states announced.
- [ ] `orientation` in both values; a horizontal group wraps.
- [ ] Each label placement; `floating` renders as `top`.
- [ ] Hit areas meet the minimums; visible boundary and dot in
      forced-colors mode.
- [ ] The `option` snippet works inline and as an attribute.
- [ ] Server-renders with its value; hydrates without warnings.

## Open questions

| #   | Question                                                                                             | Leaning                                                                                                                             |
| --- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| RG1 | Should there be a `variant` that draws each option as a bordered card (plan pickers, large choices)? | Not in 1.0. The `item` part and the `option` snippet already allow it; add the variant when a second project builds the same thing. |
