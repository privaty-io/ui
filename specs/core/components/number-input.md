# NumberInput

Status: Built (2026-12-02) · Tier 1.0 · Phase 2 · v0: forms `NumberInput` over a
native `type="number"` input; rebuilt in core

## Purpose

Entry of a number: a quantity, a price, a percentage. It shows the number
the way the user's locale writes it, accepts it typed the same way, and
holds a plain `number`. It has its own stepper buttons and never shows the
browser's spinner.

Use something else when:

| Need                                                                  | Use                            |
| --------------------------------------------------------------------- | ------------------------------ |
| Digits that are not a quantity (a phone number, an id, a postal code) | [`TextInput`](./text-input.md) |
| Choosing a number roughly, by dragging                                | `Slider` (1.x)                 |
| One of a few fixed numbers                                            | `Select`, `SegmentedControl`   |
| A code, one box per digit                                             | `PinInput` (later tier)        |

## Anatomy

`NumberInput` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts
(`field.label`, `field.marker`, `field.error`, `field.description`) plus:

| Part       | `data-ui`                | Element          | Notes                                        |
| ---------- | ------------------------ | ---------------- | -------------------------------------------- |
| Root       | `number-input`           | `<div>`          | The field wrapper. Takes `class`.            |
| Control    | `number-input.control`   | `<div>`          | The box.                                     |
| Leading    | `number-input.leading`   | wrapper          | The `icon`, or the `leading` snippet.        |
| Input      | `number-input.input`     | `<input>`        | A text input. The target element.            |
| Trailing   | `number-input.trailing`  | wrapper          | The `trailing` snippet, for example a unit.  |
| Steppers   | `number-input.steppers`  | `<div>`          | Holds the two buttons. Only when `steppers`. |
| Increment  | `number-input.increment` | `<button>`       |                                              |
| Decrement  | `number-input.decrement` | `<button>`       |                                              |
| Form input | —                        | `<input hidden>` | Only when `name` is given.                   |

## API

### Types

None of its own. `formatOptions` is `Intl.NumberFormatOptions`.

### Props

Rest props go to the visible `<input>`. The props type extends
`HTMLInputAttributes`, minus the redefined names and minus `pattern`,
`list`, `maxlength` and the attributes of other input types.

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `placeholder`, `icon`, `leading`, `trailing`,
`class`, `classes`, `ref`.

**Redefined HTML names**: `value` (a `number`, not a string); `min`, `max`
and `step` (numbers the component enforces itself; they are not rendered as
attributes); `size` (the shared `Size`); `type` (not accepted).

**Its own:**

| Prop            | Type                                                                                                                                         | Default       | Notes                                                                                       |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------- |
| `value`         | `number \| null`                                                                                                                             | `null`        | Bindable. `null` is "no number". `undefined` is read as `null`.                             |
| `defaultValue`  | `number \| null`                                                                                                                             | initial value | Reset target.                                                                               |
| `min`           | `number`                                                                                                                                     | —             | Smallest allowed value.                                                                     |
| `max`           | `number`                                                                                                                                     | —             | Largest allowed value.                                                                      |
| `step`          | `number`                                                                                                                                     | `1`           | How far one arrow key or stepper press moves the value.                                     |
| `largeStep`     | `number`                                                                                                                                     | `step × 10`   | How far `PageUp` and `PageDown` move it.                                                    |
| `formatOptions` | `Intl.NumberFormatOptions`                                                                                                                   | —             | How the number is displayed and parsed: fraction digits, grouping, percent, currency, unit. |
| `steppers`      | `boolean`                                                                                                                                    | `true`        | Shows the increment and decrement buttons.                                                  |
| `classes`       | field parts (`label`, `marker`, `description`, `error`) plus `control`, `leading`, `input`, `trailing`, `steppers`, `increment`, `decrement` | —             |                                                                                             |
| `ref`           | `HTMLInputElement \| null`                                                                                                                   | `null`        | Bindable. The visible input.                                                                |

### Snippets

| Snippet    | Argument | Notes                                          |
| ---------- | -------- | ---------------------------------------------- |
| `leading`  | —        | Content before the number.                     |
| `trailing` | —        | Content after the number, before the steppers. |

### Callbacks

| Callback        | Arguments                                            | Notes                                                      |
| --------------- | ---------------------------------------------------- | ---------------------------------------------------------- |
| `onvaluechange` | `(value, { reason: "input" \| "step" \| "commit" })` | Every change. See [Change and commit](#change-and-commit). |
| `onvaluecommit` | `(value, { reason: "blur" \| "enter" \| "step" })`   | The settled, clamped and rounded value.                    |

### Exported methods

| Method    | Notes              |
| --------- | ------------------ |
| `focus()` | Focuses the input. |

## Behavior

### Display

- Not focused, the box shows `value` formatted by the
  [formatting engine](../engines/formatting.md#numbers) with the config
  locale and `formatOptions`: the locale's decimal and grouping separators,
  and any percent sign, currency or unit. `null` shows an empty box (or
  the placeholder).
- Digits are tabular, so numbers in a column of fields line up.
- Text is aligned to the start, like other inputs. Right-aligning (a
  column of amounts) is a class on the `input` part.

### Typing

- While focused, the text is the user's. It is not reformatted on each
  key, so the cursor never jumps.
- Only characters that can be part of a number in this locale and format
  are inserted: digits, the decimal and grouping separators, a minus sign,
  and the format's own symbols. A minus sign is refused when `min` is zero
  or more; a decimal separator is refused when the format allows no
  fraction digits.
- Pasted text is accepted when the formatting engine can parse it as a
  number, and ignored otherwise.
- As the text changes, it is parsed
  ([formatting engine](../engines/formatting.md#numbers)):
  - a complete number is written to `value`, unclamped and unrounded;
  - an empty text writes `null`;
  - text that is not yet a number (`-`, `1,`) leaves `value` as it was.

### Change and commit

- **Commit** happens on `Enter` and when the input loses focus. The text is
  parsed one last time, then the number is
  1. clamped to `min` and `max`,
  2. rounded to the fraction digits the format displays,

  and the box shows it fully formatted. Text that is not a number at
  commit is replaced by the last valid `value` (which may be empty).

- If committing changed the number (clamped or rounded), `onvaluechange`
  fires with `reason: "commit"`, then `onvaluecommit`.
- `onvaluecommit` fires only if the user changed the value, and it differs
  from what it was when they began, as on
  [`TextInput`](./text-input.md#change-and-commit).
- Nothing is clamped or rounded while typing. Typing `5` on the way to
  `50` with `min={10}` must not turn into `10`.
- `step` does not restrict what can be typed. With `step={5}`, `12` is a
  legal value; whether it is acceptable is validation.

### Stepping

By arrow keys, `PageUp`/`PageDown` and the stepper buttons.

- A step moves the value by `step` (or `largeStep`) and lands on the step
  grid: multiples of `step` counted from `min`, or from zero without a
  `min`. From an off-grid value, a step goes to the next grid value in
  that direction.
- From an empty field, stepping up gives `min` (or `0` without one) and
  stepping down gives `max` (or `0`).
- Steps stop at `min` and `max`. A stepper button that cannot move the
  value is shown disabled.
- A step writes `value`, reformats the text, and fires `onvaluechange`
  with `reason: "step"`.
- Steps made with keys are committed with the next `Enter` or blur. Steps
  made with a stepper button are committed when the press ends.
- Holding a stepper button repeats the step after a short delay, getting
  faster. The repeat stops at a limit and when the pointer leaves the
  button.
- Pressing a stepper button does not move focus and does not raise an
  on-screen keyboard.
- The mouse wheel never changes the value.

### Percent, currency and units

`formatOptions` decides what the number means:

- `{ style: "percent" }`: a `value` of `0.12` shows as "12 %"; typing `12`
  gives `0.12`. `step` is in the value's terms (`0.01` for one percentage
  point).
- `{ style: "currency", currency: "DKK" }`: the symbol or code is shown by
  the format and ignored when parsing.
- Fraction digits (`minimumFractionDigits`, `maximumFractionDigits`) set
  both the display and the rounding at commit.

### Label placement

All five placements apply. With `floating`, the label rests while the field
is empty and unfocused (after the `icon`, if any) and is floated otherwise.
With a `leading` or `trailing` snippet it is always floated.

### States

- `disabled`: not focusable, not editable, steppers disabled, not
  submitted.
- `readonly`: focusable, text selectable, no typing, no stepping, steppers
  hidden, submitted. `readonly="busy"`: the same, with the steppers drawn
  as they were ([field](../engines/field.md#busy)); a press on one does
  nothing.
- `invalid`: the box takes the invalid style; the error is linked.

### Small screens and touch

- The on-screen keyboard is the decimal keypad when the format allows
  fraction digits, the numeric keypad otherwise. When negative numbers are
  allowed and the platform's numeric keypad has no minus key, the full
  keyboard is used instead.
- On coarse pointers the steppers are a minus and a plus button side by
  side at the end of the box, each with a 44 px hit area. On fine pointers
  they are two stacked chevrons, each half the height of the box. That is
  below the 24 px minimum at the `sm` and `md` sizes. It is the recorded
  exception the
  [conventions](../../conventions.md#11-responsive-and-touch) allow: the
  field itself (type the number) and the arrow keys are the equivalent
  control, right next to them.

## Keyboard

The native single-line text keys, plus:

| Key                    | Action                                                                   |
| ---------------------- | ------------------------------------------------------------------------ |
| `ArrowUp`, `ArrowDown` | One `step` up or down.                                                   |
| `PageUp`, `PageDown`   | One `largeStep` up or down.                                              |
| `Home`, `End`          | Move the text cursor, as in any text field. They never change the value. |
| `Enter`                | Commits. Inside a form it then submits the form.                         |
| `Tab`, `Shift+Tab`     | Moves focus on; leaving commits. The steppers are skipped.               |

The stepper buttons are not tab stops: the arrow keys do the same from the
input ([field engine](../engines/field.md#box-controls)). The input
exposes that through `aria-keyshortcuts`.

## Accessibility

- Follows the ARIA spinbutton pattern. The input has `role="spinbutton"`
  with `aria-valuenow` (absent while empty), `aria-valuemin`,
  `aria-valuemax`, and `aria-valuetext` set to the formatted text, so "12
  %" or "kr. 1.250,00" is what is read.
- Deviation from the pattern: `Home` and `End` always move the text
  cursor and never jump to `min` or `max`. This is an editable spinbutton,
  and the pattern itself says not to take text-editing keys away from one;
  a key that edits text on one instance and overwrites the value on
  another (pressing `Home` to fix the first digit replaces the number with
  the minimum) is a trap.
- Named by the label, described by the error and then the description.
  `aria-required`, `aria-invalid` and `aria-readonly` reflect the state.
- The stepper buttons have names from config and are reachable by pointer,
  touch and screen-reader navigation. A stepper at its limit has
  `aria-disabled`.
- A value changed by clamping or rounding at commit is announced politely
  through the [announcer](../engines/announcer.md),
  since what the user typed was replaced.

## Forms

- The visible input shows localized text, so it has no `name`. A hidden
  input carries the value as a plain number string: digits, an optional
  leading `-`, a period as the decimal separator, no grouping, no symbols
  (`1234.5`). A percent value submits as the fraction (`0.12`).
- An empty field submits an empty string.
- `disabled` removes it from the submission; `readonly` does not.
- A form reset returns it to `defaultValue`, or to the value it mounted
  with.
- `required`, `min` and `max` are not rendered as native attributes, so the
  browser never shows a bubble. Out-of-range typing is corrected at commit;
  anything else is reported through `error`.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: the [field attributes](../engines/field.md#attributes).

**Recipe** (`recipes.numberInput`): `base`; `sizes.sm` / `md` / `lg`; and
`parts.control`, `parts.leading`, `parts.input`, `parts.trailing`,
`parts.steppers`, `parts.increment`, `parts.decrement`.

Shared recipes: `field`, `control`.

**Component tokens**: none.

## Configuration

- `defaults.NumberInput` — default props.
- `locale` in [config](../foundations/config.md#locale) sets separators and
  digits.
- Labels: `labels.numberInput.increment` ("Increase"), `decrement`
  ("Decrease"), and `corrected` (a function of the formatted number:
  "Changed to 100"), announced when a commit replaced what was typed.
- Icons: `chevronUp`, `chevronDown` (fine pointers); `plus`, `minus`
  (coarse pointers).

## Usage sketches

```svelte
<NumberInput label="Quantity" bind:value={quantity} min={1} max={99} name="quantity" />

<NumberInput
  label="Unit price"
  bind:value={price}
  min={0}
  step={0.5}
  formatOptions={{ style: "currency", currency: "DKK" }}
/>

<NumberInput
  label="Discount"
  bind:value={discount}
  min={0}
  max={1}
  step={0.01}
  formatOptions={{ style: "percent", maximumFractionDigits: 1 }}
/>
```

```svelte
<!-- A unit as trailing content, no steppers -->
<NumberInput label="Weight" bind:value={weight} steppers={false} min={0}>
  {#snippet trailing()}kg{/snippet}
</NumberInput>
```

## Decisions

- **A text input with a spinbutton role, not `type="number"`.** v0 passed
  the native number input through. It cannot show grouping or a comma
  decimal in most locales, changes value on scroll, draws its own spinner,
  and validates with browser bubbles.
- **Lives in core, holds a `number`.** v0's number field was a forms
  component that held the raw DOM string while editing and left coercion
  to the form. The control now owns parsing, so every consumer gets a
  number or `null`.
- **`null` is empty** (D14), never `NaN` and never `0`.
- **Not reformatted while typing.** Live reformatting moves the cursor and
  fights the user; formatting happens at commit.
- **Clamp and round at commit, not before.** Intermediate text is often
  out of range on the way to a valid number.
- **`step` moves, it does not validate.** A typed value off the grid is
  kept. Rounding to fraction digits is controlled by the format.
- **`min`, `max`, `step` keep their HTML names** with the same meaning, but
  are enforced by the component and not rendered, because the native
  attributes validate.
- **No wheel stepping.** A page scroll that passes over a field must never
  change data.
- **Steppers are not tab stops**, and can be turned off for fields where
  stepping makes no sense (a price typed from an invoice).
- **`largeStep` and `steppers` are props of its own**, outside the shared
  vocabulary: neither HTML nor ARIA names them.

Settled or corrected while building (2026-12-02):

- **`labels.numberInput.corrected` is added.** The spec said a clamped or
  rounded number is announced, and named no text for it.
- **A value the user has not touched is never corrected.** Commit clamps
  and rounds what was typed or stepped. A value given through the prop
  that is out of range or has more digits than the format shows stays as
  it is until the user changes it, so tabbing through a form changes
  nothing. The spec did not say.
- **Typed text is filtered by character, pasted and dropped text as a
  whole.** Both a period and a comma can always be typed where the format
  has a fraction, since a keypad may have only the one the locale does not
  use.
- **A value set from outside while the user types replaces their text.**
  The prop is the source of truth, as on `TextInput`.
- **Keys with a modifier are left to the text.** `Shift+ArrowUp` selects.
- **A held stepper** repeats after 400 ms, then every 120 ms, each wait
  15 % shorter than the last, down to 30 ms. These are constants: nothing
  has asked to change them, and the
  [tokens](../foundations/tokens.md) rule would make them props, not
  tokens, when something does.
- **A press on a stepper never takes focus, wherever focus is.** The steps
  of a press are committed when it ends: pointer up, leaving the button,
  or the browser cancelling the press. A click that comes without a
  pointer, as assistive technology sends it, steps once and commits.
- **`Enter` brings the hidden input up to date before the form reads it.**
  Otherwise a caller that presses the key and submits in one go got the
  number from before the commit; Firefox under the test tools did.
- **Text typed before the page hydrates is kept, and the server's own text
  is never read back.** The first build compared the input's text with
  what the client would write. A server that was given no locale writes
  "1,234.50" where a Danish browser writes "1.234,50", so the server's
  text was taken for typing and read as 1.2345. The browser is now asked
  whether the text was changed. See the
  [field engine](../engines/field.md#decisions).
- **A stepper at its limit names a system color under forced colors.** It
  only says it is disabled (`aria-disabled`), which forced colors would
  show as enabled.
- **`aria-keyshortcuts` is `ArrowUp ArrowDown`**, absent when read-only or
  disabled.
- **iOS is recognized after mount, from the user agent**, to give a field
  that takes negative numbers the full keyboard. The server and the first
  paint ask for the keypad.

## Acceptance checklist

- [x] Renders label, box, error and description per the field contract;
      the `id` lands on the visible input.
- [x] Displays and parses correctly in `da`, `en-US`, `de`, `fr` and
      `en-IN`, for decimal, percent and currency formats.
- [x] `bind:value` works both ways, including from `undefined`; `null`
      shows empty.
- [x] While typing: complete numbers are written unclamped, empty writes
      `null`, partial text leaves `value` alone, and the text is not
      reformatted.
- [x] Characters that cannot be part of a number are not inserted; paste
      is accepted only when it parses.
- [x] Commit on `Enter` and blur: clamps, rounds to the format's fraction
      digits, reformats, and fires the callbacks in the documented order.
- [x] Unparseable text at commit reverts to the last valid value.
- [x] Every row of the key table; `Home` and `End` move the cursor and
      never change the value, with and without limits.
- [x] Stepping lands on the grid from `min`; from empty it starts at
      `min`, `max` or `0` as specified; it stops at the limits.
- [x] Stepper buttons: repeat while held, disabled at a limit, not tab
      stops, do not move focus, commit when released.
- [x] The mouse wheel does not change the value.
- [x] Spinbutton role and `aria-value…` attributes are correct, with the
      formatted text as `aria-valuetext`. (The attributes are tested. How
      a screen reader says them is not.)
- [x] Hidden input submits the plain number string, an empty string when
      empty; form reset restores the reset target.
- [x] No browser spinner, no validation bubble, in all three engines.
- [ ] Coarse pointer: minus and plus buttons with 44 px hit areas, and a
      keyboard that can type every allowed character. (The buttons and
      their hit areas are measured in Chromium with a coarse pointer
      emulated, at every size and placement. The `inputmode` is tested;
      the keyboards themselves need real phones.)
- [x] Every label placement, including `floating`.
- [x] `disabled` and `readonly` behave per the conventions table.
- [x] Same height as `TextInput` at each size.
- [x] Server and client render the same formatted text for a fixed locale.
- [x] Text typed before the page hydrates is kept, and a server writing in
      another locale than the browser does not change the value. (Checked
      against the playground in all three engines.)

## Open questions

| #   | Question                                                                                           | Leaning                                                                                               |
| --- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| NI1 | Should a typed value be snapped to the `step` grid at commit (so `step={5}` turns `12` into `10`)? | No. It silently changes what the user typed. Make it an opt-in prop if a project needs it.            |
| NI2 | Should numbers be right-aligned by default?                                                        | No. Start-aligned matches every other field in a form; tables right-align their cells.                |
| NI3 | Values beyond the safe integer range, or needing exact decimals (money in minor units)?            | Out of scope. `value` is a JavaScript number; projects with such needs store minor units as integers. |
