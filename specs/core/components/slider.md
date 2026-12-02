# Slider

Status: Approved · Tier 1.x · Phase 6 · v0: new

## Purpose

Pick a number from a range by dragging a thumb along a track: a volume, an
opacity, a zoom level, a threshold. For values where seeing the position in
the range matters more than typing an exact number.

Use something else when:

| Need                                  | Use                                                        |
| ------------------------------------- | ---------------------------------------------------------- |
| An exact number, or a large range     | [`NumberInput`](./number-input.md)                         |
| A lower and an upper bound            | `RangeSlider` (later tier)                                 |
| One of a few named levels             | [`SegmentedControl`](./segmented-control.md), `RadioGroup` |
| Showing progress, not setting a value | [`Progress`](./progress.md)                                |

## Anatomy

`Slider` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts
(`field.label`, `field.marker`, `field.error`, `field.description`) plus:

| Part       | `data-ui`           | Element          | Notes                                                                                                    |
| ---------- | ------------------- | ---------------- | -------------------------------------------------------------------------------------------------------- |
| Root       | `slider`            | `<div>`          | The field wrapper. Takes `class`.                                                                        |
| Value      | `slider.value`      | `<span>`         | The value as text, at the end of the label row. Only with `showValue`. Hidden from assistive technology. |
| Control    | `slider.control`    | `<div>`          | The pressable area that holds the track.                                                                 |
| Track      | `slider.track`      | `<div>`          | The full range.                                                                                          |
| Range      | `slider.range`      | `<div>`          | The filled part, from the minimum to the thumb.                                                          |
| Thumb      | `slider.thumb`      | `<div>`          | The handle. The target element.                                                                          |
| Marks      | `slider.marks`      | `<div>`          | Only with `marks`.                                                                                       |
| Mark       | `slider.mark`       | `<span>`         | One tick.                                                                                                |
| Mark label | `slider.mark-label` | `<span>`         | A mark's text, when it has one.                                                                          |
| Form input | —                   | `<input hidden>` | Only when `name` is given.                                                                               |

## API

### Types

```ts
interface SliderMark {
  value: number;
  label?: string;
}
```

### Props

Rest props go to the thumb.

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `disabled`, `readonly`, `name`, `size`,
`id`, `class`, `classes`, `ref`.

`labelPlacement`: a group control. The default comes from config;
`floating` renders as `top`. Not taken: `required` (a slider always has a
value), `placeholder`, `icon`, `leading`, `trailing`.

**Its own:**

| Prop           | Type                                                                                                                                     | Default        | Notes                                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------- |
| `value`        | `number`                                                                                                                                 | `min`          | Bindable. `undefined` is read as `min`. See [Decisions](#decisions).                                                  |
| `defaultValue` | `number`                                                                                                                                 | initial value  | Reset target.                                                                                                         |
| `min`          | `number`                                                                                                                                 | `0`            |                                                                                                                       |
| `max`          | `number`                                                                                                                                 | `100`          |                                                                                                                       |
| `step`         | `number`                                                                                                                                 | `1`            | The value is always `min` plus a whole number of steps.                                                               |
| `largeStep`    | `number`                                                                                                                                 | `step × 10`    | How far `PageUp` and `PageDown` move it. Same prop as on `NumberInput`.                                               |
| `orientation`  | `Orientation`                                                                                                                            | `"horizontal"` | Vertical: the minimum is at the bottom.                                                                               |
| `marks`        | `boolean \| readonly (number \| SliderMark)[]`                                                                                           | `false`        | `true` puts a tick at every step. A list puts ticks, optionally labelled, at those values.                            |
| `showValue`    | `boolean`                                                                                                                                | `false`        | Shows the value as text. Same prop as on `Progress`.                                                                  |
| `formatValue`  | `(value: number, max: number) => string`                                                                                                 | locale number  | The text for the value, on screen and for assistive technology. The same signature as on [`Progress`](./progress.md). |
| `classes`      | field parts (`label`, `marker`, `description`, `error`) plus `value`, `control`, `track`, `range`, `thumb`, `marks`, `mark`, `markLabel` | —              |                                                                                                                       |
| `ref`          | `HTMLDivElement \| null`                                                                                                                 | `null`         | Bindable. The thumb.                                                                                                  |

`min`, `max` and `step` are numbers the component enforces itself; they are
not rendered as attributes.

### Snippets

None besides `label` and `description` when they are snippets.

### Callbacks

| Callback        | Arguments                                                     | Notes                                                            |
| --------------- | ------------------------------------------------------------- | ---------------------------------------------------------------- |
| `onvaluechange` | `(value, { reason: "drag" \| "key" \| "press" \| "cancel" })` | Every change, including each one during a drag.                  |
| `onvaluecommit` | `(value, { reason: "drag" \| "key" \| "press" })`             | When the value is settled: on release, and after each key press. |

### Exported methods

| Method    | Notes              |
| --------- | ------------------ |
| `focus()` | Focuses the thumb. |

## Behavior

### The value

- Always a number between `min` and `max`, on a step. A `value` passed
  from outside that is off the range or off a step is displayed at the
  nearest allowed value and is not rewritten until the user changes it.
- If `max` is not a whole number of steps from `min`, the highest reachable
  value is the last step below it (development warning).
- Steps with decimals are rounded to the step's precision, so `0.1` steps
  never produce `0.30000000000000004`.
- With `showValue`, the value is shown through `formatValue`. The default
  is the number in the config locale
  ([formatting engine](../engines/formatting.md#numbers)).

### Dragging

Through the [gestures engine](../engines/gestures.md#drag-a-value):

- Dragging the thumb moves the value continuously, clamped and snapped to
  steps. `value` is written and `onvaluechange` fires as it moves;
  `onvaluecommit` fires once on release.
- Pressing the track or a mark moves the thumb there and continues as a
  drag if the pointer keeps moving. A press without movement is one change
  and one commit (`reason: "press"`).
- `Escape` or a lost pointer during a drag restores the value from before
  it, fires `onvaluechange` with `reason: "cancel"`, and no commit.
- On touch, moving along the slider's axis drags; moving across it scrolls
  the page.
- Pointer interaction moves focus to the thumb.

### Marks

- Ticks along the track. A tick has a label beside the track only when
  its mark gives one; `marks={true}` draws ticks without labels.
- Marks are a visual aid. They do not restrict the value: `step` does.
- `marks={true}` with more than fifty steps is a development warning.

### States

- `disabled`: not focusable; cannot be moved; dimmed; not submitted.
- `readonly`: focusable; cannot be moved by pointer or keys; is submitted.
- `invalid`: the track takes the invalid style; the error text is linked.

### Small screens and touch

The thumb's hit area is at least 44 by 44 px on coarse pointers; the track
can be pressed anywhere along it. A horizontal slider takes the width of
its container. A vertical slider needs a height from a class.

## Keyboard

Follows the ARIA "slider" pattern.

| Key                      | Action                             |
| ------------------------ | ---------------------------------- |
| `ArrowRight`, `ArrowUp`  | One `step` up.                     |
| `ArrowLeft`, `ArrowDown` | One `step` down.                   |
| `PageUp`, `PageDown`     | One `largeStep` up or down.        |
| `Home`                   | The minimum.                       |
| `End`                    | The maximum.                       |
| `Escape`                 | During a drag: cancels it.         |
| `Tab`, `Shift+Tab`       | Moves focus to and from the thumb. |

Both pairs of arrow keys work in both orientations. Each key press is a
change and a commit.

## Accessibility

- The thumb has `role="slider"`, is a tab stop, and carries
  `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-orientation`,
  and `aria-valuetext` whenever `formatValue` gives something other than
  the plain number.
- It is named by the field label and described by the error and the
  description. `aria-invalid`, `aria-readonly` and `aria-disabled` reflect
  the state.
- The visible value is a `<span>` with `aria-hidden="true"`: the slider's
  own value text is what is read. It is deliberately not an `<output>`,
  which is a polite live region and would queue a second announcement for
  every step while arrowing or dragging.
- Adjusting an ARIA slider with a touch screen reader (the swipe up and
  down gesture of VoiceOver on iOS, the volume keys or slider gesture of
  TalkBack) depends on key events the screen reader synthesizes. This is
  tested on both; if either does not deliver them, the thumb is backed by
  a visually hidden native range input.
- Marks and their labels are hidden from assistive technology; they repeat
  what the value text conveys.
- The thumb and the filled range meet 3:1 against the track and the
  surface; the focus ring shows on the thumb on keyboard focus.
- Thumb, track and range are distinguishable in forced-colors mode.

## Forms

- With a `name`, a hidden input carries the value as a
  locale-independent number string (`String(value)`), the same form
  [`NumberInput`](./number-input.md#forms) submits. It is never empty.
- `disabled` removes it from the submission; `readonly` does not.
- A form reset returns it to `defaultValue`, or to the value it mounted
  with.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: the [field attributes](../engines/field.md#attributes) and
`data-orientation`. On the thumb: `data-dragging` during a drag. On marks:
`data-in-range` for ticks at or below the value.

The library sets `--ui-slider-fraction` on the control: the value's
position in the range, from 0 to 1. The recipe places the thumb and sizes
the range from it.

**Recipe** (`recipes.slider`): `base`; `sizes.sm` / `md` / `lg`;
`orientations.horizontal` / `vertical`; `parts.value`, `control`, `track`,
`range`, `thumb`, `marks`, `mark`, `markLabel`.

Shared recipes: `field`; `pressable` for the thumb's focus ring and
pressed state. The control is as tall as a box control of the same size
(across its axis), so a horizontal slider lines up in a row with inputs.

**Component tokens**: `--ui-slider-track-size` (thickness),
`--ui-slider-thumb-size`.

## Configuration

- `defaults.Slider` — default props.
- Labels: none. Icons: none.

## Usage sketches

```svelte
<Slider label="Volume" bind:value={volume} />

<Slider
  label="Opacity"
  bind:value={opacity}
  min={0}
  max={1}
  step={0.05}
  showValue
  formatValue={(value) => formatNumber(value, { style: "percent" })}
  name="opacity"
/>

<!-- Labelled marks; save only when the user lets go -->
<Slider
  label="Quality"
  bind:value={quality}
  min={1}
  max={5}
  marks={[
    { value: 1, label: "Draft" },
    { value: 3, label: "Good" },
    { value: 5, label: "Best" },
  ]}
  onvaluecommit={save}
/>
```

## Decisions

- **`value` is always a number: there is no empty slider.** A thumb is
  always somewhere on the track. This is the one exception to "any other
  single value is `null` when empty"
  ([conventions §4](../../conventions.md#empty-values)); `undefined` is
  read as `min`. It is also why `required` is not taken.
- **A drawn thumb with the slider role, not a native range input
  underneath.** The native control cannot be given marks, a themed track
  in every browser, a vertical layout or a second thumb, and
  `RangeSlider` must share this implementation.
- **Change while dragging, commit on release**, as the conventions define
  it for sliders. A consumer that saves on every change gets a stream; one
  that saves on commit gets one call.
- **Each key press commits.** There is no "release" for a key, and waiting
  for key-up would make a held arrow key save nothing until it is let go.
- **`largeStep`, `showValue` and `formatValue` reuse names** from
  `NumberInput` and `Progress`. `marks` is new.
- **Marks do not snap.** Snapping is what `step` is for; a second rule
  would make the two fight.
- **No value bubble above the thumb in 1.x.** The value text sits in the
  label row, where it does not need positioning or cover what is above
  (SLD1).

## Acceptance checklist

- [ ] Renders label, slider, error and description per the field
      contract; the `id` lands on the thumb.
- [ ] Every row of the key table behaves as written, in both
      orientations.
- [ ] Dragging changes the value continuously, clamped and stepped;
      `onvaluechange` fires for each change and `onvaluecommit` once on
      release.
- [ ] Pressing the track moves the thumb there; a press without movement
      is one change and one commit.
- [ ] `Escape` during a drag restores the previous value with no commit.
- [ ] Decimal steps give clean numbers; a `max` off the step grid warns
      and is not reachable.
- [ ] An out-of-range `value` from outside is shown clamped and not
      rewritten.
- [ ] `bind:value` works both ways, including from `undefined` (shown as
      `min`).
- [ ] `showValue` and `formatValue`; `aria-valuetext` follows; the visible
      value is not announced separately.
- [ ] The value can be changed with VoiceOver on iOS and with TalkBack,
      using each screen reader's adjust gesture.
- [ ] `marks` as `true` and as a list, with labels; pressing a mark moves
      the thumb.
- [ ] `disabled` and `readonly` behave per the conventions table.
- [ ] The hidden input submits the number string; reset restores the reset
      target.
- [ ] On touch, dragging along the axis moves the thumb and across it
      scrolls the page; 44 px thumb hit area.
- [ ] Each label placement; `floating` renders as `top`.
- [ ] Lines up with a `TextInput` of the same size; light and dark; both
      densities; forced-colors mode.

## Open questions

| #    | Question                                                                                               | Leaning                                                                                                  |
| ---- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| SLD1 | Should the value also appear in a bubble above the thumb while dragging?                               | Not in 1.x. On touch the finger covers the label row less than it would a bubble; revisit with real use. |
| SLD2 | Should the filled range be able to start somewhere other than the minimum (a slider centered on zero)? | Later, as a prop naming the origin. `RangeSlider` covers the general case.                               |
