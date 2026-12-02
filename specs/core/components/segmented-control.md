# SegmentedControl

Status: Approved · Tier 1.0 · Phase 4 · v0: new

## Purpose

Pick one of a few options, all visible, shown as segments joined in one
bar: a view switch (list or board), a period (day, week, month), a unit.
It is a form control: it holds a value and can submit with a form.

Use something else when:

| Need                                               | Use                                                    |
| -------------------------------------------------- | ------------------------------------------------------ |
| More than about five options, or long labels       | `Select`                                               |
| Options that need descriptions or stack vertically | `RadioGroup`                                           |
| Switching between panels of content                | `Tabs`                                                 |
| Several options on at once                         | `CheckboxGroup`, or `ToggleButton`s in a `ButtonGroup` |
| On or off                                          | `Switch`                                               |

## Anatomy

`SegmentedControl` is a group field
([field engine](../engines/field.md#groups)), so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts
(`field.label`, `field.marker`, `field.description`, `field.error`) plus:

| Part          | `data-ui`                         | Element          | Notes                                                    |
| ------------- | --------------------------------- | ---------------- | -------------------------------------------------------- |
| Root          | `segmented-control`               | `<div>`          | The group element and the target element. Takes `class`. |
| Control       | `segmented-control.control`       | `<div>`          | The bar that holds the segments.                         |
| Indicator     | `segmented-control.indicator`     | `<span>`         | The highlight behind the selected segment. Decorative.   |
| Segment       | `segmented-control.segment`       | `<button>`       | One per option.                                          |
| Segment icon  | `segmented-control.segment-icon`  | wrapper          | The option's `icon`.                                     |
| Segment label | `segmented-control.segment-label` | `<span>`         | The option's `label`. Visually hidden with `iconOnly`.   |
| Form input    | —                                 | `<input hidden>` | Only when `name` is given.                               |

## API

### Types

`OptionValue` and `OptionItem` come from the
[option contract](../../conventions.md#9-the-option-contract).
`SegmentedControl` is generic over the value type `V` and the option type
`O`.

### Props

Rest props go to the root, the group element.

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `class`, `classes`, `ref`. As a group control it has
no `placeholder`, `icon`, `leading` or `trailing`, and
`labelPlacement="floating"` renders as `top`.

**Its own:**

| Prop           | Type                  | Default       | Notes                                                                                                              |
| -------------- | --------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------ |
| `options`      | `readonly (V \| O)[]` | required      | Option contract, without groups.                                                                                   |
| `value`        | `V \| null`           | `null`        | Bindable. `null` is "nothing selected".                                                                            |
| `defaultValue` | `V \| null`           | initial value | Reset target.                                                                                                      |
| `iconOnly`     | `boolean`             | `false`       | Shows each option's icon without its label. The label stays the segment's accessible name and becomes its tooltip. |

### Snippets

| Snippet  | Argument                         | Replaces                                                   |
| -------- | -------------------------------- | ---------------------------------------------------------- |
| `option` | `{ option, selected, disabled }` | The content of one segment. The segment and its role stay. |

Optional; works inline or as an attribute. An option's `icon` and `label`
are rendered by default. An option's `description` is not shown; it is
used as the segment's accessible description.

### Callbacks

| Callback        | Arguments             | Notes                                                         |
| --------------- | --------------------- | ------------------------------------------------------------- |
| `onvaluechange` | `(value, { option })` | User-caused changes only.                                     |
| `onvaluecommit` | `(value, { option })` | Fires together with the change; there is no in-between state. |

### Exported methods

| Method    | Notes                                                     |
| --------- | --------------------------------------------------------- |
| `focus()` | Focuses the selected segment, else the first enabled one. |

## Behavior

- **Selecting.** Pressing a segment selects it. With the keyboard, moving
  to a segment selects it (selection follows focus).
- **Exactly one, once chosen.** A selected segment cannot be deselected by
  pressing it again. `null` is only a starting state, or a state set from
  outside.
- **The indicator** slides from the previous segment to the new one, using
  motion tokens. No movement with reduced motion. With nothing selected
  there is no indicator.
- **Disabled options** are dimmed, cannot be selected, and are skipped by
  the arrow keys.
- **States.** `disabled`: no segment can be focused or selected; not
  submitted. `readonly`: every segment can be focused and read, with the
  arrow keys moving focus without selecting; nothing can be changed; is
  submitted. `invalid`: the bar takes the invalid style.
- **A `value` that matches no option** is kept; no segment is shown as
  selected until a matching option appears.
- **Groups in `options`** are not supported: development warning, and the
  options are used as one flat list.
- **Size.** The bar is exactly as tall as a button or input of the same
  `size`. By default it is as wide as its content; given a wider box
  (`class="w-full"`), the segments share the width equally.
- **Labels** never wrap and are never cut off.

### When the segments do not fit

The control is meant for options that fit. When they do not, the bar
scrolls horizontally inside its own box, keeps the selected and the focused
segment in view, and shows a fade at the clipped edge. It never wraps onto
a second line. A control that regularly needs to scroll should be a
`Select`.

### Small screens and touch

- No change of presentation: the bar is the same on every viewport.
- On coarse pointers every segment has a hit area of at least 44 by 44 px,
  also at `size="sm"`.
- With `iconOnly`, the tooltip does not appear on touch; the icon has to
  be understandable without it.

## Keyboard

Follows the ARIA "radio group" pattern. One tab stop for the whole
control; arrow keys wrap
([collection engine](../engines/collection.md#navigation)).

| Key                       | Action                                                                                      |
| ------------------------- | ------------------------------------------------------------------------------------------- |
| `Tab`, `Shift+Tab`        | Into the control: focus the selected segment, else the first enabled one. Out of it: leave. |
| `ArrowRight`, `ArrowDown` | Focus and select the next enabled segment. Wraps.                                           |
| `ArrowLeft`, `ArrowUp`    | Focus and select the previous enabled segment. Wraps.                                       |
| `Home`, `End`             | Focus and select the first or last enabled segment.                                         |
| `Space`                   | Selects the focused segment, when nothing is selected yet.                                  |

While `readonly`, the arrow keys, `Home` and `End` move focus between the
segments without selecting, as in a read-only
[`RadioGroup`](./radio-group.md#keyboard), so a keyboard or screen-reader
user can still hear every choice. `Space` does nothing.

Inside a [`Toolbar`](./toolbar.md) the segments join the toolbar's own
arrow-key sequence. There, moving onto a segment does not select it;
`Enter` or `Space` does, as the toolbar pattern requires.

## Accessibility

- The root has `role="radiogroup"`, named by the field label and
  described by the error and description. `aria-required`, `aria-invalid`,
  `aria-readonly` and `aria-disabled` reflect the state.
- Each segment has `role="radio"` and `aria-checked`. A disabled segment
  has `aria-disabled`.
- The error is also linked to the segment that is the tab stop, because a
  description on the group is not read reliably when focus lands on a
  segment ([field engine](../engines/field.md#groups)).
- With `iconOnly`, and for any option rendered without visible text, the
  option's `label` is the segment's accessible name. Development warning
  when `iconOnly` is set and an option has no `icon`.
- Icons and the indicator are hidden from assistive technology.
- The selected segment is told apart by more than color: the indicator is
  a visible shape, and it keeps a boundary in forced-colors mode.

## Forms

- With a `name`, a hidden input carries `String(value)`; nothing selected
  submits an empty string.
- `disabled` removes it from the submission; `readonly` does not.
- A form reset returns it to `defaultValue`, or to the value it had when
  it mounted.
- `required` sets `aria-required` and the marker. An empty required
  control is reported through `error` by whatever validates the form.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: `data-field` and the other
[field attributes](../engines/field.md#attributes), and
`data-orientation="horizontal"`. On segments: `aria-checked`,
`aria-disabled`.

**Recipe** (`recipes.segmentedControl`): `base`; `sizes.sm` / `md` / `lg`;
`parts.control`, `indicator`, `segment`, `segmentIcon`, `segmentLabel`.

Shared recipes: `field` for the label and messages; `pressable` for the
segments' hover, pressed and focus-ring behavior.

**Component tokens**: `--ui-segmented-control-radius`,
`--ui-segmented-control-inset` (the gap between the bar's edge and the
indicator).

## Configuration

- `defaults.SegmentedControl` — default props.
- Labels: none.
- Icons: none.

## Usage sketches

```svelte
<!-- Bare values -->
<SegmentedControl label="Period" options={["Day", "Week", "Month"]} bind:value={period} />

<!-- Icons only, label hidden but still the name -->
<SegmentedControl
  label="View"
  labelPlacement="hidden"
  options={[
    { value: "list", label: "List", icon: ListIcon },
    { value: "board", label: "Board", icon: ColumnsIcon },
  ]}
  bind:value={view}
  iconOnly
/>

<!-- Custom segment content, inline -->
<SegmentedControl label="Status" options={statuses} bind:value={status} name="status">
  {#snippet option({ option })}
    {option.label} <Badge>{option.count}</Badge>
  {/snippet}
</SegmentedControl>

<!-- The same snippet passed as an attribute -->
<SegmentedControl label="Status" options={statuses} bind:value={status} option={statusSegment} />
```

## Decisions

- **Radio-group semantics, not tabs and not toggle buttons.** It holds one
  value out of several. Tabs own panels; toggle buttons are independent.
- **A form control with the full field contract.** A period switch in a
  filter form should submit, validate and reset like every other field.
- **Driven by `options`, no child components.** The segments are data,
  like a select's options (D2).
- **No `clearable`.** A radio group has no "none" once something is
  chosen. A control that needs "none" offers it as an option.
- **No `multiple`.** The value type would change; that is a
  `CheckboxGroup` or a group of `ToggleButton`s.
- **No option groups.** The
  [option contract](../../conventions.md#9-the-option-contract) lets
  `options` hold groups; here they are not supported, which is a recorded
  exception. A handful of joined segments has no room for group labels, and
  a choice that needs grouping is a `Select` or a `RadioGroup`.
- **`iconOnly` is a prop on the control, not a missing label on the
  option.** Every option keeps a `label`, so the accessible name cannot be
  forgotten. `iconOnly` is new vocabulary, named after the feature it
  turns on.
- **No typeahead.** The radio-group pattern has none, and with a handful
  of segments the arrow keys are enough.
- **Up and down arrows work in a horizontal bar**, as the radio-group
  pattern specifies, although horizontal collections otherwise ignore
  them.
- **Scrolls instead of wrapping or collapsing.** A control that turns
  into a different control when the window narrows is unpredictable; a bar
  on two lines stops reading as one choice.
- **Horizontal only in 1.0.** A vertical one-of-several is `RadioGroup`.

## Acceptance checklist

- [ ] Renders label, bar, description and error per the field contract;
      every label placement works, with `floating` rendering as `top`.
- [ ] Options as bare values and objects render; `value` is typed from
      the options; groups warn and flatten.
- [ ] Pressing selects; pressing the selected segment changes nothing.
- [ ] Every row of the key table behaves as written; one tab stop;
      wrapping; disabled segments skipped.
- [ ] `bind:value` works both ways; callbacks fire for user changes only,
      with the option.
- [ ] `disabled`: not focusable, not submitted. `readonly`: focusable,
      unchangeable, submitted.
- [ ] An unmatched `value` is kept and shows no selection.
- [ ] `iconOnly` hides labels visually, keeps them as names, shows them as
      tooltips, and warns for an option without an icon.
- [ ] The indicator moves between segments; no movement with reduced
      motion; visible in forced-colors mode.
- [ ] Overflow: the bar scrolls, keeps the selected and focused segment
      in view, never wraps.
- [ ] Hidden input submits the value as a string, an empty string when
      empty; form reset returns to the reset target.
- [ ] Roles and states match the Accessibility section, checked with a
      screen reader in each supported browser.
- [ ] Same height as `Button` and `TextInput` at each size; 44 px hit area
      on coarse pointers; light and dark; both densities.
- [ ] Server-renders with the selected segment marked and hydrates
      without warnings.

## Open questions

| #   | Question                                                                 | Leaning                                                          |
| --- | ------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| SC1 | Should a vertical orientation exist?                                     | Not in 1.0. `RadioGroup` covers vertical one-of-several.         |
| SC2 | Should the bar have variants (for example a quieter outline-only style)? | No. One look; a project that wants another overrides the recipe. |
