# Switch

Status: Built (2026-12-02) · Tier 1.0 · Phase 2 · v0: new

## Purpose

Turn one setting on or off, with the change taking effect at once: enable
notifications, make a document public, use compact mode.

Use something else when:

| Need                                                    | Use                         |
| ------------------------------------------------------- | --------------------------- |
| A yes-or-no answer submitted later with a form          | [`Checkbox`](./checkbox.md) |
| Choosing between two named options ("Monthly / Yearly") | `SegmentedControl`          |
| A button that stays pressed in a toolbar                | `ToggleButton`              |

## Anatomy

`Switch` is a field with an inline label, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts
(`field.label`, `field.marker`, `field.error`, `field.description`) plus:

| Part    | `data-ui`        | Element                                 | Notes                                                |
| ------- | ---------------- | --------------------------------------- | ---------------------------------------------------- |
| Root    | `switch`         | `<div>`                                 | The field wrapper. Takes `class`.                    |
| Control | `switch.control` | `<div>`                                 | The hit area. Holds the input and the track.         |
| Input   | `switch.input`   | `<input type="checkbox" role="switch">` | The target element. Invisible, covering the control. |
| Track   | `switch.track`   | `<span>`                                | The drawn track.                                     |
| Thumb   | `switch.thumb`   | `<span>`                                | The part that slides.                                |
| Spinner | `switch.spinner` | wrapper                                 | Inside the thumb, only while loading.                |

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

Not taken: `placeholder`, `icon`, `leading`, `trailing`.

**Redefined HTML names**: `checked` (bindable); `value` (the string
submitted when on); `size` (the shared `Size`); `type` (not accepted).

**Its own, or different here:**

| Prop             | Type                                                                                                         | Default       | Notes                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------------------ | ------------- | ----------------------------------------------------------------------------------------- |
| `checked`        | `boolean`                                                                                                    | `false`       | Bindable. On or off. `undefined` is read as `false`.                                      |
| `defaultChecked` | `boolean`                                                                                                    | initial value | Reset target.                                                                             |
| `value`          | `string`                                                                                                     | `"on"`        | What is submitted under `name` when on.                                                   |
| `loading`        | `boolean`                                                                                                    | `false`       | The change is being saved: shows a spinner and ignores toggling. See [Loading](#loading). |
| `labelPlacement` | `LabelPlacement`                                                                                             | `"end"`       | An inline control: does not follow the configured default. `floating` renders as `end`.   |
| `classes`        | field parts (`label`, `marker`, `description`, `error`) plus `control`, `input`, `track`, `thumb`, `spinner` | —             |                                                                                           |
| `ref`            | `HTMLInputElement \| null`                                                                                   | `null`        | Bindable.                                                                                 |

### Snippets

None of its own. `label` and `description` accept a snippet.

### Callbacks

| Callback          | Arguments       | Notes                                                                 |
| ----------------- | --------------- | --------------------------------------------------------------------- |
| `oncheckedchange` | `(checked, {})` | When the user toggles. May return a promise; see [Loading](#loading). |
| `onvaluecommit`   | `(checked, {})` | Fires together with `oncheckedchange`.                                |

### Exported methods

| Method    | Notes               |
| --------- | ------------------- |
| `focus()` | Focuses the switch. |

## Behavior

### Toggling

- Pressing the track or the label toggles `checked`. So does `Space` while
  focused.
- The thumb slides to the other side. With reduced motion it changes sides
  without sliding.
- The thumb is not draggable. A tap or click is the whole interaction.
- The label does not change with the state: "Notifications" stays
  "Notifications", on and off.
- **A refused change shows the old state.** A native checkbox flips its
  own checked state the moment it is pressed, before the write to
  `checked` can be refused. So after any write that a function binding
  refuses, the control writes the prop's value back to the element, and
  the thumb is where `checked` says it is.

### Loading

A switch takes effect at once, which usually means saving something.

- **`loading`**: the switch stays focusable, ignores toggling by pointer
  and keyboard, and shows a spinner in the thumb. It keeps its position.
- **Pending from a promise** (SW1): when the `oncheckedchange` handler
  returns a promise, the switch is loading until it settles.
  - The thumb has already moved: the new state is shown at once.
  - Further toggles are ignored until it settles.
  - The spinner appears only if the promise is still pending after the
    `--ui-delay-spinner` delay, so a fast save does not flicker.
  - If the promise **resolves**, the switch returns to normal in its new
    state.
  - If it **rejects**, the switch writes `checked` back to what it was
    before the toggle, without firing `oncheckedchange` again. The
    rejection is not caught or hidden; it surfaces exactly as it would
    without the switch's involvement.
  - An explicit `loading` prop takes precedence and shows the spinner
    immediately.
- A consumer that would rather not show the new state until it is saved
  refuses the write with a function binding on `checked`, sets `loading`
  while saving, and updates the state itself afterwards.

### Label and messages

| Placement  | Layout                                                              |
| ---------- | ------------------------------------------------------------------- |
| `end`      | Switch, then label. The default.                                    |
| `start`    | Label, then switch at the end of the row. Common in settings lists. |
| `top`      | Label above the switch.                                             |
| `hidden`   | Switch only; the label is still the accessible name.                |
| `floating` | Renders as `end`.                                                   |

The error and the description sit under the label, aligned with its text.

### States

- `disabled`: not focusable, cannot be toggled, dimmed, not submitted.
- `readonly`: focusable, cannot be toggled, submitted when on.
- `loading`: focusable, cannot be toggled for now, submitted when on.
- `invalid`: the track takes the invalid style; the error is linked.

### Small screens and touch

The hit area is at least 24 by 24 px, and at least 44 by 44 px on coarse
pointers, at every `size`. The drawn track does not grow.

## Keyboard

Follows the ARIA switch pattern.

| Key                | Action                              |
| ------------------ | ----------------------------------- |
| `Space`            | Toggles.                            |
| `Tab`, `Shift+Tab` | Moves focus to and from the switch. |

While loading, `Space` does nothing.

Deviation from the pattern: `Enter` does not toggle (the pattern lists it
as optional). Inside a form, `Enter` keeps its native meaning.

## Accessibility

- A native checkbox with `role="switch"`: announced as a switch that is on
  or off.
- Named by the label, described by the error and then the description.
- Loading sets `aria-busy="true"` and `aria-disabled="true"`. Native
  `disabled` is not used for loading, so focus is not lost.
- `aria-readonly` is set when read-only; `aria-invalid` and
  `aria-required` reflect their props.
- A switch that reverts after a failed save announces it politely through
  the [announcer](../engines/announcer.md), as a status message that names
  the switch and its restored state ("Notifications: not saved, still
  off"). The rejection arrives later, when focus may be somewhere else, so
  the state change on the element alone would go unheard. Saying _why_ it
  failed is the consumer's, through `error` or a toast.
- On and off differ by the thumb's position, not by color alone. The track
  and thumb keep visible boundaries in forced-colors mode.
- The spinner is hidden from assistive technology.

## Forms

- The native input carries `name` and `value`; no hidden input.
- On, it submits `name=value`. Off, it submits nothing, as a checkbox does
  ([field engine](../engines/field.md#form-participation)).
- `disabled` removes it from the submission; `readonly` and `loading` do
  not.
- A form reset returns `checked` to `defaultChecked`, or to the state it
  mounted with.
- `required` is not rendered as the native attribute; no browser bubble.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: the [field attributes](../engines/field.md#attributes);
`data-filled` while on; `data-loading` while loading or pending. The track
is styled from the input before it: its native `:checked`, `:disabled` and
`:focus-visible`, and `data-invalid` and `data-readonly` on the input.

**Recipe** (`recipes.switch`): `base`; `sizes.sm` / `md` / `lg`; and
`parts.control`, `parts.input`, `parts.track`, `parts.thumb`,
`parts.spinner`.

Shared recipes: `field` for the label, marker and messages.

**Component tokens**: `--ui-switch-width`, `--ui-switch-height` (the
track), `--ui-switch-thumb-gap` (space between thumb and track edge).

## Configuration

- `defaults.Switch` — default props: `labelPlacement`, `size`.
- Labels: `labels.switch.revertedOn` ("not saved, still on"),
  `labels.switch.revertedOff` ("not saved, still off"), announced after the
  switch's label when a failed save reverts it.
- Icons: `spinner`.

## Usage sketches

```svelte
<Switch label="Email notifications" bind:checked={notify} />

<!-- save() returns a promise: busy until it settles, back to the old state if it fails -->
<Switch
  label="Public"
  description="Anyone with the link can view"
  bind:checked={isPublic}
  oncheckedchange={save}
/>

<!-- A settings row: label first -->
<Switch label="Compact mode" labelPlacement="start" bind:checked={compact} />
```

```svelte
<!-- Show the new state only once it is saved -->
<Switch
  label="Two-factor authentication"
  bind:checked={() => enabled, requestChange}
  loading={saving}
/>
```

## Decisions

- **A native checkbox with the switch role.** It gives form submission,
  label behavior and the on/off states without re-implementing them.
- **`value` is the submitted string, as on a native checkbox**, not the
  data the control holds (that is `checked`). This is HTML's meaning of
  the attribute and a recorded exception to the shared vocabulary, the
  same one [`Checkbox`](./checkbox.md) makes. The callbacks still report
  `checked`: `onvaluecommit` exists so a forms layer can treat every
  control alike, and for a switch the settled value is its on/off state.
- **Separate from `Checkbox`.** A switch acts now; a checkbox is an answer
  that is submitted later. The difference is in meaning, which is why it
  is a component and not a variant.
- **A returned promise drives loading and a failed one reverts.** This is
  D16 applied to the control whose whole point is an immediate effect. It
  removes the "set busy, try, revert on error" block from every settings
  screen. `Checkbox` does not do this: its value is normally saved with a
  form, not by itself.
- **The new state shows at once.** Waiting for the save before the thumb
  moves makes the switch feel broken. A consumer who needs that order has
  the function binding.
- **The revert does not fire `oncheckedchange`.** The user did not cause
  it ([conventions §4](../../conventions.md#change-callbacks)).
- **`onvaluecommit` fires with the toggle, not when the save settles.**
  The control cannot know what "saved" means for a handler that returns
  nothing.
- **Label at the end by default**, independent of config, like `Checkbox`.
- **No dragging.** It adds a gesture and its edge cases to something a tap
  does well.
- **No on/off text inside the track.** It needs translation, does not fit
  at small sizes, and the position already says it.
- **SW1 is settled: a returned promise drives loading and a rejected one
  reverts.** Tried in the playground in the three browsers: the thumb
  moves at once, the spinner comes after the delay, a failed save puts the
  thumb back and says so, and the rejection still reaches the page.
- **With the label at the start the switch stands at the end of the row**,
  as a settings list has it, and the label is no wider than its text, so a
  press on the empty part of the row toggles nothing
  ([field engine](../engines/field.md#inline-controls)).
- **The revert is said with the switch's name**: its `aria-label`, or else
  the text of its label, then `labels.switch.revertedOn` or
  `revertedOff`.
- **A press before the page has hydrated is kept**, and on a read-only or
  loading switch it is put back, as on a [`Checkbox`](./checkbox.md), with
  which it shares the state that does this.
- **Read-only is a dashed track with no fill.** Under forced colors a
  track that is on is filled with `Highlight`, and the thumb has a border
  of its own, which is what tells on from off there.
- **The control part is a `<div>`**, the frame's own, not a `<span>`.

## Acceptance checklist

- [x] Renders switch, label, error and description per the field contract;
      the `id` lands on the `<input>`.
- [x] Pressing the track, pressing the label and `Space` each toggle;
      `Enter` does not.
- [x] `bind:checked` works both ways, including from `undefined`; a
      function binding can refuse a change.
- [x] `oncheckedchange` and `onvaluecommit` fire together, for user
      toggles only.
- [x] `loading`: focusable, toggling ignored, spinner shown, `aria-busy`
      and `aria-disabled` set.
- [x] A handler returning a promise: new state shown at once, second
      toggle ignored, spinner only after the delay, normal on resolve,
      reverted on reject without a callback, and the rejection still
      reaches the page.
- [ ] Announced as a switch with on/off; a revert is announced through the
      announcer with the switch's label, also when focus has moved on.
      (The role, the state and the text handed to the announcer are tested.
      Heard on GitHub's runners on 2026-12-05, under VoiceOver with WebKit and
      NVDA with Chromium and with Firefox: "Email notifications, switch, on",
      then "off" and "on" for a press, and the description after a switch that
      has one. A revert has not been heard.)
- [x] After a write refused by a function binding, the element's checked
      state matches `checked`.
- [x] Each label placement; `floating` renders as `end`; a configured
      default placement does not move the label.
- [x] `disabled` and `readonly` behave per the conventions table.
- [x] Submits `name=value` when on and nothing when off; form reset
      restores the reset target.
- [x] Hit area meets the minimums at every size. (24 px is tested; 44 px
      for a coarse pointer was measured in the playground with the pointer
      emulated.)
- [x] Visible in forced-colors mode; no movement with reduced motion.
      (Both checked in the playground with the setting emulated in
      Chromium.)
- [x] Server-renders in its state; hydrates without warnings.

## Open questions

None. SW1 (a returned promise drives loading and a rejected one reverts)
is settled as written; see Decisions.
