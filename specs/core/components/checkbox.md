# Checkbox

Status: Built (2026-12-02) · Tier 1.0 · Phase 2 · v0: `Checkbox` (a native
box), reworked

## Purpose

One yes-or-no choice that is submitted with the rest of a form: agree to
terms, remember me, include archived items. It can also show a mixed state,
for a box that stands for several others.

Use something else when:

| Need                                                 | Use                                    |
| ---------------------------------------------------- | -------------------------------------- |
| A setting that takes effect the moment it is changed | [`Switch`](./switch.md)                |
| Several boxes holding one list value                 | [`CheckboxGroup`](./checkbox-group.md) |
| Exactly one of several options                       | [`RadioGroup`](./radio-group.md)       |
| A button that stays pressed                          | `ToggleButton`                         |

## Anatomy

`Checkbox` is a field with an inline label, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts
(`field.label`, `field.marker`, `field.error`, `field.description`) plus:

| Part      | `data-ui`            | Element                   | Notes                                                |
| --------- | -------------------- | ------------------------- | ---------------------------------------------------- |
| Root      | `checkbox`           | `<div>`                   | The field wrapper. Takes `class`.                    |
| Control   | `checkbox.control`   | `<div>`                   | The hit area. Holds the input and the box.           |
| Input     | `checkbox.input`     | `<input type="checkbox">` | The target element. Invisible, covering the control. |
| Box       | `checkbox.box`       | `<span>`                  | The drawn box.                                       |
| Indicator | `checkbox.indicator` | icon                      | The check mark, or a dash when indeterminate.        |

## API

### Types

None.

### Props

Rest props go to the `<input>`. The props type extends
`HTMLInputAttributes`, minus the redefined names and the attributes of
other input types.

**From the field contract**, unchanged: `label`, `description`, `error`,
`invalid`, `required`, `disabled`, `readonly`, `name`, `size`, `id`,
`class`, `classes`, `ref`.

Not taken: `placeholder`, `icon`, `leading`, `trailing` (there is no box
to put them in).

**Redefined HTML names**: `checked` (bindable); `value` (the string
submitted when checked, not the control's state); `size` (the shared
`Size`); `type` (not accepted).

**Its own, or different here:**

| Prop             | Type                                                                                                | Default       | Notes                                                                                   |
| ---------------- | --------------------------------------------------------------------------------------------------- | ------------- | --------------------------------------------------------------------------------------- |
| `checked`        | `boolean`                                                                                           | `false`       | Bindable. `undefined` is read as `false`.                                               |
| `defaultChecked` | `boolean`                                                                                           | initial value | Reset target.                                                                           |
| `indeterminate`  | `boolean`                                                                                           | `false`       | Bindable. Shows the mixed state. Display only; it is not submitted.                     |
| `value`          | `string`                                                                                            | `"on"`        | What is submitted under `name` when checked.                                            |
| `labelPlacement` | `LabelPlacement`                                                                                    | `"end"`       | An inline control: does not follow the configured default. `floating` renders as `end`. |
| `classes`        | field parts (`label`, `marker`, `description`, `error`) plus `control`, `input`, `box`, `indicator` | —             |                                                                                         |
| `ref`            | `HTMLInputElement \| null`                                                                          | `null`        | Bindable.                                                                               |

### Snippets

None of its own. `label` and `description` accept a snippet, for a label
that contains a link.

### Callbacks

| Callback                | Arguments             | Notes                                                                      |
| ----------------------- | --------------------- | -------------------------------------------------------------------------- |
| `oncheckedchange`       | `(checked, {})`       | When the user toggles.                                                     |
| `onindeterminatechange` | `(indeterminate, {})` | When a user toggle ends the mixed state.                                   |
| `onvaluecommit`         | `(checked, {})`       | Fires together with `oncheckedchange`; a checkbox has no in-between state. |

### Exported methods

| Method    | Notes                 |
| --------- | --------------------- |
| `focus()` | Focuses the checkbox. |

## Behavior

### Toggling

- Pressing the box or the label toggles `checked`. So does `Space` while
  focused.
- A link or other interactive element inside the label works on its own
  and does not toggle the box.
- The hit area is the control and the label together.
- When a consumer's function binding refuses a toggle, the native checkbox
  has already flipped; the component writes the element's checked state
  back from the prop, so the box always shows what `checked` holds. The
  same applies while `readonly`.

### The mixed state

- While `indeterminate`, the box shows a dash, whatever `checked` is.
- A user toggle on an indeterminate checkbox sets `indeterminate` to
  `false` and `checked` to `true`.
- The component never sets `indeterminate` to `true` by itself. The
  consumer derives it, typically from the boxes this one stands for.

### Label and messages

| Placement  | Layout                                            |
| ---------- | ------------------------------------------------- |
| `end`      | Box, then label. The default.                     |
| `start`    | Label, then box.                                  |
| `top`      | Label above the box.                              |
| `hidden`   | Box only; the label is still the accessible name. |
| `floating` | Renders as `end`.                                 |

- The error and the description sit under the label, aligned with its
  text, not under the box.
- A label that wraps keeps the box aligned with its first line.
- The marker follows the label as on any field.

### States

- `disabled`: not focusable, cannot be toggled, dimmed, not submitted.
- `readonly`: focusable, cannot be toggled by pointer or keyboard,
  submitted when checked. The native element has no read-only state; the
  component provides it.
- `invalid`: the box takes the invalid style; the error is linked.
- `required`: the box must be checked for the field to be valid. The
  component marks and announces it; checking that it holds is validation.

### Small screens and touch

The hit area is at least 24 by 24 px, and at least 44 by 44 px on coarse
pointers, for every `size` and also when the label is hidden. The drawn box
does not grow.

## Keyboard

| Key                | Action                                |
| ------------------ | ------------------------------------- |
| `Space`            | Toggles.                              |
| `Tab`, `Shift+Tab` | Moves focus to and from the checkbox. |

`Enter` does not toggle. Inside a form it does what it does on a native
checkbox.

## Accessibility

- Follows the ARIA checkbox pattern, two-state and tri-state, through a
  native checkbox: the role and the checked, unchecked and mixed states
  come from the platform.
- Named by the label, described by the error and then the description.
- `aria-required` and `aria-invalid` reflect the state. `aria-readonly` is
  set when read-only.
- The drawn box and its icon are hidden from assistive technology.
- The focus ring is drawn around the box.
- State is not shown by color alone: the check mark and the dash are
  shapes, and the box keeps a visible boundary in forced-colors mode.

## Forms

- The native checkbox carries `name` and `value`; no hidden input.
- Checked, it submits `name=value`. Unchecked, it submits nothing, as a
  native checkbox does
  ([field engine](../engines/field.md#form-participation)).
- `indeterminate` has no effect on what is submitted.
- `disabled` removes it from the submission; `readonly` does not.
- A form reset returns `checked` to `defaultChecked`, or to the state it
  mounted with. `indeterminate` is left as it is.
- `required` is not rendered as the native attribute; no browser bubble.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: the [field attributes](../engines/field.md#attributes);
`data-filled` is present while checked or indeterminate. The drawn box is
styled from the input before it: its native `:checked`, `:disabled` and
`:focus-visible`, and `data-indeterminate`, `data-invalid` and
`data-readonly` on the input for what the element has no state for.

**Recipe** (`recipes.checkbox`): `base`; `sizes.sm` / `md` / `lg`; and
`parts.control`, `parts.input`, `parts.box`, `parts.indicator`.

Shared recipes: `field` for the label, marker and messages.
[`CheckboxGroup`](./checkbox-group.md) draws its boxes with this recipe's
`box` and `indicator`, so they cannot drift apart.

**Component tokens**: `--ui-checkbox-size` (the box's edge; defaults to the
current control icon size), `--ui-checkbox-radius`.

## Configuration

- `defaults.Checkbox` — default props: `labelPlacement`, `size`.
- Labels: none.
- Icons: `check`, `minus`.

## Usage sketches

```svelte
<Checkbox label="Remember me" bind:checked={remember} name="remember" />

<Checkbox
  label="Send me product updates"
  description="About one email a month"
  bind:checked={updates}
  name="updates"
  value="yes"
/>
```

```svelte
<!-- A label with a link -->
<Checkbox bind:checked={accepted} required error={errors.terms}>
  {#snippet label()}I accept the <Link href="/terms">terms</Link>{/snippet}
</Checkbox>
```

```svelte
<!-- Standing for several rows -->
<Checkbox
  label="Select all"
  labelPlacement="hidden"
  checked={allSelected}
  indeterminate={someSelected && !allSelected}
  oncheckedchange={toggleAll}
/>
```

## Decisions

- **A real checkbox under a drawn box.** v0 styled the native box with the
  accent color, which cannot follow the theme tokens or show a consistent
  check mark across browsers. Keeping the native input underneath keeps the
  role, the states, form submission and label behavior for free.
- **It is a full field.** v0's `Checkbox` repeated the label and error
  markup by hand and had no description. It now uses the field engine like
  every other control.
- **Label at the end by default, independent of config.** A form with
  labels on top still wants "☐ Remember me"
  ([conventions §8](../../conventions.md#label-placement)).
- **`value` is the submitted string.** HTML's meaning, kept. The state is
  `checked`.
- **`readonly` works.** HTML has none for checkboxes, which is why v0
  consumers disabled them during submit and lost them from the data.
- **Unchecked submits nothing.** Native behavior, kept; servers and
  `FormData` code expect it.
- **A user toggle always resolves mixed to checked.** The native rule
  depends on the hidden `checked` value underneath, which no user can see.
- **`onvaluecommit` passes `checked`.** Every form control has a commit
  callback with the same name; here the value it carries is the boolean.
- **No `children`.** The label is `label`, as on every field.
- **The mixed state is a property, marked with `data-indeterminate`.**
  HTML has no attribute for it, so a server cannot send the state itself
  and `:indeterminate` matches nothing until a script has run. The input
  carries `data-indeterminate`, which a server renders and the styles go
  by; the property is set once the component has its element. Found while
  building: the first version wrote an `indeterminate` attribute into the
  server's markup, which HTML does not have.
- **The box is styled from the input, not from the root.** The input
  carries `data-invalid` and `data-readonly` next to its native states, so
  a box in a [`CheckboxGroup`](./checkbox-group.md), which has one root
  for many boxes, is styled by the same classes. The spec had the state
  come from native pseudo-classes alone.
- **Read-only is a dashed box with no fill**, as on a control with a box.
  The check mark stays, in the text color.
- **A press before the page has hydrated is kept**, as typed text is, and
  reported once as a change after mount. On a read-only box it is put
  back. The browser is asked whether the state changed since the server
  wrote it ([field engine](../engines/field.md#form-participation)).
- **Under forced colors a checked box is filled with `Highlight`.** The
  class that names the system color selects as narrowly as the class that
  sets the fill; a broader one loses, and the browser then paints the
  author's fill as the page's background, with the mark invisible on it.
- **The control part is a `<div>`**, the frame's own, not a `<span>`.

## Acceptance checklist

- [x] Renders box, label, error and description per the field contract;
      the `id` lands on the `<input>`.
- [x] Pressing the box, pressing the label and `Space` each toggle; a link
      inside the label does not.
- [x] `bind:checked` works both ways, including from `undefined`; a
      toggle refused by a function binding leaves the box as it was.
- [x] `oncheckedchange` and `onvaluecommit` fire together for user toggles
      only.
- [x] `indeterminate` shows the dash and is announced as mixed; a user
      toggle sets `checked` to `true`, clears `indeterminate` and fires
      both change callbacks. (The announcement is heard by `apps/checks`,
      on the playground's page: VoiceOver in WebKit says "mixed", NVDA in
      Chromium and in Firefox "half checked".)
- [x] Each label placement; `floating` renders as `end`; a configured
      default placement does not move the label.
- [x] Messages align with the label text; a wrapping label keeps the box
      on the first line.
- [x] `disabled`: not focusable, not submitted. `readonly`: focusable,
      cannot be toggled, submitted when checked.
- [x] Submits `name=value` when checked and nothing when unchecked; form
      reset restores the reset target.
- [x] Hit area meets the minimums at every size, also with a hidden label.
      (24 px is tested; 44 px for a coarse pointer was measured in the
      playground with the pointer emulated.)
- [x] Visible boundary and check mark in forced-colors mode. (Checked in
      the playground with forced colors emulated in Chromium, not on a
      Windows contrast theme.)
- [x] No browser validation bubble with `required`.
- [x] Server-renders in its state; hydrates without warnings.

## Open questions

None.
