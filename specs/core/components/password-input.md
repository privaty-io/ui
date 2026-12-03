# PasswordInput

Status: Built (2026-12-02) · Tier 1.0 · Phase 2 · v0: new (v0: `Input` with
`type="password"`)

## Purpose

Entry of a password or another secret, masked by default, with a toggle to
show what was typed.

Use something else when:

| Need                                        | Use                            |
| ------------------------------------------- | ------------------------------ |
| Text that is not secret                     | [`TextInput`](./text-input.md) |
| A short numeric code, one box per character | `PinInput` (later tier)        |

## Anatomy

`PasswordInput` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts
(`field.label`, `field.marker`, `field.error`, `field.description`) plus:

| Part    | `data-ui`                | Element    | Notes                                         |
| ------- | ------------------------ | ---------- | --------------------------------------------- |
| Root    | `password-input`         | `<div>`    | The field wrapper. Takes `class`.             |
| Control | `password-input.control` | `<div>`    | The box.                                      |
| Leading | `password-input.leading` | wrapper    | The `icon`, or the `leading` snippet.         |
| Input   | `password-input.input`   | `<input>`  | The target element.                           |
| Reveal  | `password-input.reveal`  | `<button>` | The show/hide toggle. Only when `revealable`. |

## API

### Types

None.

### Props

Rest props go to the `<input>`. The props type extends
`HTMLInputAttributes` with the same omissions as
[`TextInput`](./text-input.md#props).

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `placeholder`, `icon`, `leading`, `class`, `classes`,
`ref`.

Not taken: `trailing` (the end of the box belongs to the toggle) and
`type` (the component sets it).

**Redefined HTML names**: `size` (the shared `Size`), `value` (a string).

**Its own:**

| Prop           | Type                                                                                                 | Default       | Notes                                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------- |
| `value`        | `string`                                                                                             | `""`          | Bindable. `undefined` is read as empty; the component writes `""`.                                                    |
| `defaultValue` | `string`                                                                                             | initial value | Reset target.                                                                                                         |
| `revealed`     | `boolean`                                                                                            | `false`       | Bindable. Whether the text is shown in the clear.                                                                     |
| `revealable`   | `boolean`                                                                                            | `true`        | Whether the toggle is offered at all.                                                                                 |
| `autocomplete` | `"current-password" \| "new-password" \| "one-time-code" \| "off"`                                   | —             | The HTML attribute. Should always be given; see [Autofill](#autofill).                                                |
| `maxlength`    | `number`                                                                                             | —             | Enforced by the control, as on [`TextInput`](./text-input.md#length-limit); the native `minlength` is never rendered. |
| `classes`      | field parts (`label`, `marker`, `description`, `error`) plus `control`, `leading`, `input`, `reveal` | —             |                                                                                                                       |
| `ref`          | `HTMLInputElement \| null`                                                                           | `null`        | Bindable.                                                                                                             |

### Snippets

| Snippet   | Argument | Notes                    |
| --------- | -------- | ------------------------ |
| `leading` | —        | Content before the text. |

### Callbacks

| Callback           | Arguments                                | Notes                                                  |
| ------------------ | ---------------------------------------- | ------------------------------------------------------ |
| `onvaluechange`    | `(value, { reason: "input" })`           | On every edit.                                         |
| `onvaluecommit`    | `(value, { reason: "blur" \| "enter" })` | On `Enter` and blur, if changed since the last commit. |
| `onrevealedchange` | `(revealed, {})`                         | When the user toggles.                                 |

### Exported methods

| Method    | Notes              |
| --------- | ------------------ |
| `focus()` | Focuses the input. |

## Behavior

### Masking and revealing

- The text is masked unless `revealed`.
- The toggle switches `revealed`. Its icon shows what pressing it will do.
- Toggling keeps the text, the cursor position and the selection.
- A pointer press on the toggle does not take focus from the input, so
  typing continues. Activated by keyboard, the toggle keeps focus so it can
  be pressed again.
- `revealed` returns to `false` when the form the field belongs to is
  submitted or reset, so a shown password is not left on screen or handed
  to a password manager as plain text.
- With `revealable={false}` there is no toggle and `revealed` is ignored.
- Spell checking, auto-correction and auto-capitalization are off in both
  states.

### Change and commit

As [`TextInput`](./text-input.md#change-and-commit): `value` on every edit;
commit on `Enter` and blur when changed. The value is never trimmed or
altered.

### Autofill

- `autocomplete` tells the browser and password managers what the field
  is: `current-password` to sign in, `new-password` to set one (which also
  enables generated passwords), `one-time-code` for a code.
- There is no default, because the two password values mean opposite
  things and a wrong guess fills a new-password field with the old
  password. Development warning when `autocomplete` is missing.
- The visible input carries `name` and `autocomplete`, in both the masked
  and the revealed state.

### Label placement

All five placements apply. With `floating` the label rests while the input
is empty and unfocused (after the `icon`, if any) and is floated otherwise;
with a `leading` snippet it is always floated. An autofilled password floats
the label with no script.

### States

- `disabled`: not focusable, not editable, not submitted; the toggle is
  disabled too.
- `readonly`: focusable, not editable, submitted; the toggle still works.
- `invalid`: the box takes the invalid style; the error is linked.

### Small screens and touch

The toggle has a hit area of at least 44 px on coarse pointers, within the
box.

## Keyboard

| Where  | Key              | Action                                           |
| ------ | ---------------- | ------------------------------------------------ |
| Input  | `Enter`          | Commits. Inside a form it then submits the form. |
| Input  | `Tab`            | Moves to the toggle.                             |
| Toggle | `Enter`, `Space` | Shows or hides the text.                         |
| Toggle | `Tab`            | Moves focus on.                                  |

The toggle is a tab stop: showing a password has no key on the input
itself ([field engine](../engines/field.md#box-controls)).

## Accessibility

- A native input. Masked, it is a password field; revealed, a text field.
- The toggle is a `<button>` with a constant name from config and
  `aria-pressed` for its state, and `aria-controls` pointing at the input.
  The name does not change with the state, so the state is not announced
  twice.
- Revealing and hiding is announced through the button's pressed state.
  The password itself is never announced by the component.
- Named by the label, described by the error and then the description.
  `aria-required`, `aria-invalid` and `aria-readonly` reflect the state.
- Icons are hidden from assistive technology.

## Forms

- The `<input>` carries the `name`; no hidden input.
- Submits the text as typed; an empty field submits an empty string.
- `disabled` removes it from the submission; `readonly` does not.
- A form reset returns it to `defaultValue`, or to the text it mounted
  with, and masks it.
- `required` sets `aria-required` and the marker only.
- Server-rendering a password value into the markup is the consumer's
  decision; the component renders whatever `value` it is given.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: the [field attributes](../engines/field.md#attributes). On the
toggle: `aria-pressed`.

**Recipe** (`recipes.passwordInput`): `base`; `sizes.sm` / `md` / `lg`; and
`parts.control`, `parts.leading`, `parts.input`, `parts.reveal`.

Shared recipes: `field`, `control`.

**Component tokens**: none.

## Configuration

- `defaults.PasswordInput` — default props.
- Labels: `labels.passwordInput.reveal` ("Show password").
- Icons: `eye`, `eyeOff`.

## Usage sketches

```svelte
<!-- Signing in -->
<PasswordInput
  label="Password"
  bind:value={password}
  name="password"
  autocomplete="current-password"
  required
/>

<!-- Choosing a new one -->
<PasswordInput
  label="New password"
  bind:value={next}
  name="new-password"
  autocomplete="new-password"
  description="At least 12 characters"
  error={errors.password}
/>

<!-- An API key that must stay masked -->
<PasswordInput label="API key" bind:value={key} autocomplete="off" revealable={false} />
```

## Decisions

- **Its own component.** v0 used `Input type="password"`, with no way to
  show the text. The toggle, the autofill rules and the masking behavior
  are specific enough to keep out of `TextInput`.
- **`revealed` is bindable state**, with its own change callback, like
  every other piece of state a consumer might hold. The name is ours:
  neither HTML nor ARIA has one.
- **`revealable` exists** because some secrets (an API key shown once, a
  field under a security policy) must not be revealable.
- **The toggle is a tab stop.** There is no keyboard way to reveal from
  the input itself.
- **Masked again on submit.** Some password managers only offer to save a
  field that is a password field at submit time.
- **No default `autocomplete`, and a warning without it.** Getting it
  wrong breaks password managers silently.
- **No `clearable`, no `trailing`, no counter.** The end of the box has one
  job.
- **No strength meter.** What counts as strong is the project's policy.
  Show it through `description`, or build the meter next to the field.

Settled or corrected while building (2026-12-02):

- **Masked on submit at once, on the element.** The state alone would
  reach the page after the browser and a password manager have read the
  field.
- **Masked again on reset as well**, with the text going back to its reset
  target.
- **`onrevealedchange` has an empty detail object**, so that a reason can
  be added later without changing the signature.
- **The selection is put back after the type changes.** Switching an
  input between `password` and `text` can move its caret.
- **The toggle is disabled with the field and kept for a read-only one:**
  reading a read-only secret is still reading.
- **`revealable={false}` wins over `revealed`.** The field stays masked.

## Acceptance checklist

- [x] Renders label, box, error and description per the field contract;
      the `id` lands on the `<input>`.
- [x] Masked by default; the toggle reveals and hides; text, cursor and
      selection survive toggling.
- [x] `bind:revealed` works both ways; `onrevealedchange` fires for user
      toggles only.
- [x] A pointer press on the toggle leaves focus in the input; keyboard
      activation leaves it on the toggle.
- [x] Masked again on form submit and on reset.
- [x] `revealable={false}` renders no toggle.
- [x] Toggle: a tab stop, named from config, `aria-pressed` follows.
- [x] Development warning without `autocomplete`.
- [ ] Password managers in Chrome, Firefox and Safari fill and offer to
      save, for `current-password` and `new-password`. (Not checked: the
      test browsers have no password manager. The attributes they go by
      are tested.)
- [x] `bind:value`, change and commit behave as on `TextInput`.
- [ ] Every label placement; `floating` floats for an autofilled value.
      (Every placement is tested. Autofill cannot be triggered in a test
      browser; the rule that floats the label for it is the field
      engine's.)
- [x] `disabled` and `readonly` behave per the conventions table.
- [x] Submits its text; form reset restores the reset target.
- [x] No browser validation bubble; a native submit is never blocked.
- [x] Same height as `TextInput` at each size.

## Open questions

| #   | Question                                                            | Leaning                                                                                                                |
| --- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| PW1 | Should it warn when Caps Lock is on?                                | Yes, as a small hint under the box, but after 1.0. It needs a label and a decision on where it sits next to the error. |
| PW2 | Should `revealed` also reset to `false` when the field loses focus? | No. Checking what you typed and then tabbing to "Sign in" is the normal flow; submit already masks it.                 |
