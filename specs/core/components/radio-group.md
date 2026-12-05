# RadioGroup

Status: Built (2026-12-02) · Tier 1.0 · Phase 2 · v0: new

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

| Part             | `data-ui`                      | Element                   | Notes                                                    |
| ---------------- | ------------------------------ | ------------------------- | -------------------------------------------------------- |
| Root             | `radio-group`                  | `<div role="radiogroup">` | The target element. Takes `class`.                       |
| Control          | `radio-group.control`          | `<div>`                   | Holds the items.                                         |
| Group            | `radio-group.group`            | `<div>`                   | One per option group.                                    |
| Group label      | `radio-group.group-label`      | `<div>`                   |                                                          |
| Item             | `radio-group.item`             | `<label>`                 | One option: radio and text. The whole item is pressable. |
| Input            | `radio-group.input`            | `<input type="radio">`    | Invisible, one per item.                                 |
| Radio            | `radio-group.radio`            | `<span>`                  | The drawn circle.                                        |
| Indicator        | `radio-group.indicator`        | `<span>`                  | The dot of the chosen option.                            |
| Item icon        | `radio-group.item-icon`        | icon                      | The option's `icon`, between the radio and the label.    |
| Item label       | `radio-group.item-label`       | `<span>`                  | The option's `label`.                                    |
| Item description | `radio-group.item-description` | `<span>`                  | The option's `description`.                              |
| Form input       | —                              | `<input hidden>`          | Only with a `name`. Carries the value.                   |

There is no standalone `Radio` component: one radio button on its own has
no use.

## API

### Types

`OptionValue`, `OptionItem` and `OptionGroup` come from the
[option contract](../../conventions.md#9-the-option-contract). `RadioGroup`
is generic over one type, `E`: the type of an entry of `options`. What a
value and an option are follows from it, as `OptionValueOf<E>` and
`OptionOf<E>`. Options written in the markup give `string` or `number`; a
list declared `as const`, or one with a type of its own, gives its union.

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
| `options`      | `readonly (E & OptionEntry)[]`                                                                                                                                                   | required      | Option contract.                                                     |
| `value`        | `OptionValueOf<E> \| null`                                                                                                                                                       | `null`        | Bindable. `null` is "nothing chosen". `undefined` is read as `null`. |
| `defaultValue` | `OptionValueOf<E> \| null`                                                                                                                                                       | initial value | Reset target.                                                        |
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
- `Shift` held with one of these keys changes nothing: it moves and
  chooses as the key alone does. A key held with `Ctrl`, `Alt` or `Meta`
  is left to the browser, and does nothing to the group.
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
- Every radio says its position with `aria-posinset` and `aria-setsize`,
  counted across the whole group. A browser counts radios by their shared
  `name`, and these share none. NVDA reads the position from them, with
  Chromium and with Firefox ("Express, radio button, checked, Next day, 2 of
  3"). VoiceOver with WebKit does not: it says "1 of 1" of every radio
  (open question RG3).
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
- The radios submit nothing. Each has a `name` of its own, which is for
  the browser and not for the form, and a `form` attribute that names no
  form, so no form owns it
  ([why](#decisions)).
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
styled from their input: its native state, and `data-invalid` and
`data-readonly` on it. The drawn radio of an item has `data-choice-mark`,
which is what places it on the first line of the option.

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
  {#snippet option({ option, selected })}
    <strong>{option.label}</strong>
    {option.price}
    {#if selected}<Badge tone="accent">Current</Badge>{/if}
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
- **Every radio has a name of its own, and no form owns it.** The spec
  had the radios carry no `name`. WebKit takes all radios without one, in
  one form, for a single group: from a radio in one `RadioGroup`, `Tab`
  then passes over the next `RadioGroup` altogether, and its own arrow
  keys, when a modifier is held, move the choice across into it. One name
  for the whole group is worse: the browsers then decide the tab stop
  themselves. With nothing chosen, Chromium and Firefox enter such a group
  at its first radio in both directions, and Firefox cannot reach it at
  all when its first option is disabled. A name per radio makes each a
  group of one to the browser, so tabbing, movement and exclusion stay the
  library's in every browser. A name would be submitted, so each radio
  also has `form=""`, which gives it no form owner. That attribute does
  not name a form, which a validator reports; the alternatives are a
  keyboard trap in Safari or names in the submission.
- **Reset goes by the form the group stands in**, or the one its `form`
  prop names, since no form owns the radios and the browser leaves them
  alone.
- **The position is given**, with `aria-posinset` and `aria-setsize`,
  because radios that share no name are not counted by the browser.
- **`Shift` with an arrow key is a plain arrow key.** Firefox acts on an
  arrow key with `Shift` held as well, and chooses the radio that focus is
  on. Chromium and Firefox both move through a native radio group with
  it, so this is also what a user of those expects.
- **Generic over one type, the entry of `options`**, as on
  [`CheckboxGroup`](./checkbox-group.md#decisions), for the same reason.
  The `option` snippet's argument is `selected`, as the table says; the
  sketch said `checked`.
- **The root is a `<div role="radiogroup">`**, not a `fieldset` with a
  `legend` ([field engine](../engines/field.md#groups)).
- **Before the page has hydrated nothing unchecks a radio.** With a name
  of its own each one is alone, so two can be pressed and both show as
  chosen until the script runs. The one later in the list is then taken,
  the other unchecked, and the choice reported once. A press in a
  read-only group or on a disabled option is put back. Whether this can be
  done better is open, as RG2.
- **Under forced colors the chosen radio is filled with `Highlight`** and
  its dot drawn in `HighlightText`; in a read-only group, which has no
  fill, the dot is `CanvasText`. A disabled option names `GrayText`.

## Acceptance checklist

- [x] Renders the group, its label, items, error and description per the
      field contract; the `id` lands on the group element.
- [x] Options as bare values, objects and groups all render; `value` is
      typed from the options.
- [x] `bind:value` works both ways, including from `undefined`; `null`
      shows nothing chosen; an unknown value is kept.
- [x] Every row of the key table, in both orientations.
- [x] One tab stop; tabbing in with nothing chosen chooses nothing.
- [x] `onvaluechange` and `onvaluecommit` fire together, for user choices
      only, with the chosen option.
- [x] Group `disabled`, option `disabled` and `readonly` behave as
      specified; disabled options are skipped by arrows.
- [x] Submits `String(value)` through the hidden input in every state: a
      chosen option, a disabled chosen option, a value with no option, and
      an empty string while nothing is chosen; the radios submit nothing;
      form reset restores the reset target.
- [ ] Each radio is announced with its label as name, its description as
      description, and its position in the group ("2 of 3"), although the
      radios share no `name`. (Heard on GitHub's runners on 2026-12-05: NVDA
      says all of it with Chromium and with Firefox. VoiceOver with WebKit
      says the name, the description and the group, and "1 of 1" for the
      position: open question RG3.)
- [x] A choice refused by a function binding leaves the previous option
      shown as chosen.
- [ ] `role="radiogroup"` with name, description, required, invalid and
      read-only states announced.
      (The role and the attributes are tested. Heard on GitHub's runners on
      2026-12-05, under VoiceOver with WebKit and NVDA with Chromium and with
      Firefox: the group and its name as focus enters it, "Delivery, grouping"
      from NVDA and "Delivery radio group" from VoiceOver. Its description and
      the required, invalid and read-only states have not been heard.)
- [x] `orientation` in both values; a horizontal group wraps.
- [x] Each label placement; `floating` renders as `top`.
- [x] Hit areas meet the minimums; visible boundary and dot in forced-colors
      mode. (44 px for a coarse pointer and forced colors were checked in
      the playground with the setting emulated in Chromium.)
- [x] The `option` snippet works inline and as an attribute.
- [x] Server-renders with its value; hydrates without warnings.

## Open questions

| #   | Question                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Leaning                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| RG1 | Should there be a `variant` that draws each option as a bordered card (plan pickers, large choices)?                                                                                                                                                                                                                                                                                                                                                                                                      | Not in 1.0. The `item` part and the `option` snippet already allow it; add the variant when a second project builds the same thing.                                                                                                                                                                                                                                                                                                                                                                                |
| RG2 | Can the radios of a group exclude each other before the page has hydrated? Each has a name of its own from the server on, so two can be pressed and both show as chosen until the script runs. The same markup leaves a keyboard user with the one tab stop until then: the other radios are out of the tab order and no script answers the arrow keys (read from the markup, not tried).                                                                                                                 | Probably, and to be investigated. To try first: the server gives every radio of a group one name, so the browser treats them as a native group until the script runs, and the component gives each its own name once it has mounted. To check in the three browsers: that the chosen radio stays chosen when the names change; that a group with nothing chosen can be tabbed into before hydration, also in Firefox with a first option that is disabled; that an early choice is still reported once. Not tried. |
| RG3 | VoiceOver with WebKit says "1 of 1" of every radio. WebKit counts native radios by their shared `name` and takes no `aria-posinset` or `aria-setsize` on them: a page of three ways to write a group showed it (one name: "1 of 3"; a name each, with the attributes: "1 of 1"; no name, with the attributes: no position at all, and one tab stop). The radios have a name each because a shared one hands the tab stop and the arrow keys to the browser, which is what the names were taken apart for. | Leave it for 1.0: the name, the state and the group are said. The way out is a radio that is no native input, which gives up what RG2 is about as well, and is decided with it.                                                                                                                                                                                                                                                                                                                                    |
