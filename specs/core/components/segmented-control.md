# SegmentedControl

Status: Built (2026-12-03) · Tier 1.0 · Phase 4 · v0: new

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

The indicator is one element that is moved to the chosen segment. Until it
has been measured, on a server and before the page has hydrated, the chosen
segment draws the same shape itself.

An option's `description` is rendered next to its segment, hidden, for the
segment to be described by.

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
`name`, `form`, `size`, `id`, `class`, `classes`, `ref`. As a group control it has
no `placeholder`, `icon`, `leading` or `trailing`, and
`labelPlacement="floating"` renders as `top`.

**Its own:**

| Prop           | Type                  | Default       | Notes                                                                                                                                                         |
| -------------- | --------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `options`      | `readonly (V \| O)[]` | required      | Option contract, without groups.                                                                                                                              |
| `value`        | `V \| null`           | `null`        | Bindable. `null` is "nothing selected".                                                                                                                       |
| `defaultValue` | `V \| null`           | initial value | Reset target.                                                                                                                                                 |
| `iconOnly`     | `boolean`             | `false`       | Shows each option's icon without its label. The label stays the segment's accessible name and becomes its tooltip. An option without an icon keeps its label. |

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
  `size`. By default it is as wide as its segments, each as wide as its own
  content. Given a width (`class="w-full"`, `class="w-80"`), the bar fills
  it and the segments share it equally.
- **The root is as wide as the bar**, unlike other fields, which fill their
  container. A label that is longer than the bar makes both that wide. The
  description and the error wrap in the bar's width and never change it.
- **Labels** never wrap and are never cut off.

### When the segments do not fit

The control is meant for options that fit. When they do not, the bar
scrolls horizontally inside its own box, keeps the selected and the focused
segment in view, and shows a fade at the clipped edge. It never wraps onto
a second line. A control that regularly needs to scroll should be a
`Select`.

The bar has no scrollbar: it is too low for one. It is a scroller only
while the segments do not fit, and only then does it clip, so in that state
the hit area of a segment is the segment itself.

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
| `Space`, `Enter`          | Selects the focused segment, when nothing is selected yet.                                  |

Where text runs from right to left, `ArrowLeft` and `ArrowRight` change
places. `ArrowDown` and `ArrowUp` do not.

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
- The error is also linked to every segment, as in
  [`RadioGroup`](./radio-group.md), because a description on the group is
  not read reliably when focus lands on a segment
  ([field engine](../engines/field.md#groups)).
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
[field attributes](../engines/field.md#attributes),
`data-orientation="horizontal"`, and `data-indicator` once the indicator
stands at the chosen segment. On the control: `data-scrolls` while the
segments do not fit, with `data-overflow-left` and `data-overflow-right`
for an edge with more beyond it. On segments: `aria-checked`,
`aria-disabled`, and `data-icon-only` where only the icon shows. The
indicator is placed and sized by `--ui-indicator-x`, `--ui-indicator-y`,
`--ui-indicator-width` and `--ui-indicator-height`, which the component
writes on it.

**Recipe** (`recipes.segmentedControl`): `base`; `sizes.sm` / `md` / `lg`;
`parts.control`, `indicator`, `segment`, `segmentIcon`, `segmentLabel`.

Shared recipes: `field` for the label and messages; `pressable` for the
segments' hover, pressed and focus-ring behavior.

**Component tokens**: `--ui-segmented-control-radius` (the control
radius), `--ui-segmented-control-inset` (the gap between the bar's edge and
the indicator, `0.125rem`).

## Configuration

- `defaults.SegmentedControl` — `labelPlacement`, `size`.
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

Corrections made while building (D30):

- **The root is as wide as its bar.** Every other field fills its
  container, and a class on its root could then not ask the bar to do the
  same. Here the root shrinks to the bar, the bar fills the root, and one
  utility class on the root decides the width, as on a `Button`. The price
  is that a long message under a narrow bar wraps in the bar's width; a
  width on the root gives it room.
- **Segments are as wide as their own content** by default, and equal only
  when they share a width they were given.
- **The indicator is measured.** It is placed where the chosen segment
  stands, by custom properties the component writes, and slides only when
  the choice changes. When the bar or its text changes size it is at its
  segment at once. Before the first measurement the chosen segment draws
  the shape itself, so a server and a page without script show the choice.
- **The error goes with every segment**, as `RadioGroup` does it, and not
  only with the tab stop.
- **A segment is a `<button>` with the radio role**, so `Enter` presses it
  as `Space` does.
- **A disabled option is not natively disabled.** It says `aria-disabled`,
  stays what a screen reader finds, can be the value shown, and refuses the
  press that would focus it.
- **The focus ring of a segment is drawn inside it.** A bar that scrolls
  would cut a ring that stands outside.
- **Whether the bar scrolls is asked of the segments**, not of the bar's
  scroll width: where the pointer is a finger the hit area of a segment
  reaches out of the bar, and would count as content that does not fit.
- **A bar that scrolls keeps the chosen segment in view without moving the
  page.** It scrolls itself sideways; `scrollIntoView` would take the page
  along as the page loads.
- **`iconOnly` with an option that has no icon** shows that option's
  label, with a development warning. With an `option` snippet the label is
  added for assistive technology.
- **The tooltip of `iconOnly` is the `tooltip` attachment**, related to
  nothing: the label is the segment's name already.
- **`form`**, as on `RadioGroup`, for a control that stands outside its
  form.
- **The group says `aria-disabled`** when the control is disabled, as the
  Accessibility section has it; its segments are natively disabled.

Not verified, and why:

- **A screen reader.** Roles, names and states were read as Playwright
  works them out from the page, in the three browsers. No screen reader has
  read them.
- **In a `Toolbar`.** The toolbar is not built; what a segment does inside
  one is built with it.
- **A phone.** The hit area on a coarse pointer and a tap were tried with
  Chromium's emulation. Scrolling the bar with a finger was not tried.

## Acceptance checklist

- [x] Renders label, bar, description and error per the field contract;
      every label placement works, with `floating` rendering as `top`.
- [x] Options as bare values and objects render; `value` is typed from
      the options; groups warn and flatten.
- [x] Pressing selects; pressing the selected segment changes nothing.
- [x] Every row of the key table behaves as written; one tab stop;
      wrapping; disabled segments skipped.
- [x] `bind:value` works both ways; callbacks fire for user changes only,
      with the option.
- [x] `disabled`: not focusable, not submitted. `readonly`: focusable,
      unchangeable, submitted.
- [x] An unmatched `value` is kept and shows no selection.
- [x] `iconOnly` hides labels visually, keeps them as names, shows them as
      tooltips, and warns for an option without an icon.
- [x] The indicator moves between segments; no movement with reduced
      motion; visible in forced-colors mode.
- [x] Overflow: the bar scrolls, keeps the selected and focused segment
      in view, never wraps.
- [x] Hidden input submits the value as a string, an empty string when
      empty; form reset returns to the reset target.
- [x] Roles and states match the Accessibility section, checked with a screen
      reader in each supported browser.
      They match as Playwright works them out from the page in each browser.
      Heard on GitHub's runners on 2026-12-05, under VoiceOver with WebKit and
      NVDA with Chromium and with Firefox: "Period, grouping. Day, radio
      button, not checked, 1 of 3" from NVDA and "Day radio button, 1 of 3
      Period radio group" from VoiceOver, and the next segment as chosen with
      its place for an arrow key.
- [x] Same height as `Button` and `TextInput` at each size; 44 px hit area
      on coarse pointers; light and dark; both densities.
- [x] Server-renders with the selected segment marked and hydrates
      without warnings.

## Open questions

| #   | Question                                                                 | Leaning                                                          |
| --- | ------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| SC1 | Should a vertical orientation exist?                                     | Not in 1.0. `RadioGroup` covers vertical one-of-several.         |
| SC2 | Should the bar have variants (for example a quieter outline-only style)? | No. One look; a project that wants another overrides the recipe. |
