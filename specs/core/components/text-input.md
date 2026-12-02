# TextInput

Status: Approved · Tier 1.0 · Phase 2 · v0: `Input`, renamed and narrowed
to text

## Purpose

One line of free text: a name, an email address, a URL, a phone number.

Use something else when:

| Need                                    | Use                                    |
| --------------------------------------- | -------------------------------------- |
| More than one line                      | [`Textarea`](./textarea.md)            |
| A password or other secret              | [`PasswordInput`](./password-input.md) |
| Text that searches or filters something | [`SearchInput`](./search-input.md)     |
| A number                                | [`NumberInput`](./number-input.md)     |
| A date or time                          | `DateInput`, `DatePicker`, `TimeInput` |
| Text with suggestions to pick from      | `Combobox`                             |

## Anatomy

`TextInput` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts
(`field.label`, `field.marker`, `field.error`, `field.description`) plus:

| Part     | `data-ui`             | Element    | Notes                                                       |
| -------- | --------------------- | ---------- | ----------------------------------------------------------- |
| Root     | `text-input`          | `<div>`    | The field wrapper. Takes `class`.                           |
| Control  | `text-input.control`  | `<div>`    | The box: border, background, focus ring.                    |
| Leading  | `text-input.leading`  | wrapper    | The `icon`, or the `leading` snippet.                       |
| Input    | `text-input.input`    | `<input>`  | The target element.                                         |
| Trailing | `text-input.trailing` | wrapper    | The `trailing` snippet.                                     |
| Clear    | `text-input.clear`    | `<button>` | Only when `clearable` and there is text.                    |
| Counter  | `text-input.counter`  | `<div>`    | Only when `counter`. Under the box, at the end of the line. |

## API

### Types

```ts
type TextInputType = "text" | "email" | "url" | "tel";
```

### Props

Rest props go to the `<input>`. The props type extends
`HTMLInputAttributes`, minus the redefined names below and minus attributes
that belong to other input types or would bring browser-drawn UI
(`pattern`, `min`, `max`, `step`, `list`, `multiple`, `accept`, `checked`).

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `placeholder`, `icon`, `leading`, `trailing`,
`class`, `classes`, `ref`.

**Redefined HTML names**: `type` (a `TextInputType`, not any input type),
`size` (the shared `Size`, not a character width), `value` (a string).
`required` is the field contract's prop and is not rendered as the native
attribute.

**Its own:**

| Prop           | Type                                                                                                                       | Default       | Notes                                                                                  |
| -------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------- |
| `value`        | `string`                                                                                                                   | `""`          | Bindable. `undefined` is read as empty; the component writes `""`.                     |
| `defaultValue` | `string`                                                                                                                   | initial value | Reset target.                                                                          |
| `type`         | `TextInputType`                                                                                                            | `"text"`      | Chooses the on-screen keyboard and text behavior. See [Types of text](#types-of-text). |
| `clearable`    | `boolean`                                                                                                                  | `false`       | Shows a clear button while there is text.                                              |
| `maxlength`    | `number`                                                                                                                   | —             | Typing and pasting stop at the limit. See [Length limit](#length-limit).               |
| `counter`      | `boolean`                                                                                                                  | `false`       | Shows the character count; with `maxlength`, as "count / limit".                       |
| `classes`      | field parts (`label`, `marker`, `description`, `error`) plus `control`, `leading`, `input`, `trailing`, `clear`, `counter` | —             |                                                                                        |
| `ref`          | `HTMLInputElement \| null`                                                                                                 | `null`        | Bindable.                                                                              |

### Snippets

| Snippet    | Argument | Notes                                                         |
| ---------- | -------- | ------------------------------------------------------------- |
| `leading`  | —        | Content before the text: a unit, a protocol, a small control. |
| `trailing` | —        | Content after the text.                                       |

`label` and `description` also accept a snippet
([conventions §5](../../conventions.md#text-or-snippet)).

### Callbacks

| Callback        | Arguments                                 | Notes                                                                  |
| --------------- | ----------------------------------------- | ---------------------------------------------------------------------- |
| `onvaluechange` | `(value, { reason: "input" \| "clear" })` | On every edit.                                                         |
| `onvaluecommit` | `(value, { reason: "blur" \| "enter" })`  | When the text is settled. See [Change and commit](#change-and-commit). |

Native handlers (`oninput`, `onkeydown`, `onfocus`, `onblur`, `onpaste`, …)
reach the `<input>` untouched.

### Exported methods

| Method    | Notes              |
| --------- | ------------------ |
| `focus()` | Focuses the input. |

Selecting text and moving the cursor go through `ref`.

## Behavior

### Types of text

No `type` renders a browser-validated input
([field engine](../engines/field.md#no-browser-validation)). Each one sets
hints instead:

| `type`  | Rendered `type` | `inputmode` | Also set                                      |
| ------- | --------------- | ----------- | --------------------------------------------- |
| `text`  | `text`          | —           | —                                             |
| `email` | `text`          | `email`     | `autocapitalize="none"`, `spellcheck="false"` |
| `url`   | `text`          | `url`       | `autocapitalize="none"`, `spellcheck="false"` |
| `tel`   | `tel`           | `tel`       | `spellcheck="false"`                          |

- An explicit `inputmode`, `autocapitalize`, `spellcheck`, `enterkeyhint`
  or `autocomplete` passed by the consumer wins.
- `autocomplete` is never guessed: an email field is not always the user's
  own address. Set it where autofill is wanted (`autocomplete="email"`).
- Whether the text _is_ a valid email or URL is validation, which arrives
  through `error`.

### Change and commit

- `value` is written, and `onvaluechange` fires, on every edit: typing,
  deleting, pasting, cutting, dropping text, autofill, and the clear
  button.
- `onvaluecommit` fires on `Enter` and when the input loses focus, in both
  cases only if the text differs from the last committed text (at first,
  the text it mounted with). Tabbing through an untouched field commits
  nothing.
- `Enter` commits before any form submission it causes.
- While an input method is composing (accented characters, CJK input), the
  `Enter` that confirms the composition does not commit.
- The component never trims or otherwise alters what was typed.

### Clear button

- Shown while `clearable`, the input has text, and it is neither disabled
  nor read-only.
- Pressing it empties the text, moves focus to the input, and fires
  `onvaluechange("", { reason: "clear" })`. The commit follows on blur or
  `Enter` like any other edit.
- It is not a tab stop: with a keyboard, text is cleared by deleting it.

### Leading and trailing content

- `icon` renders at the start of the box. A `leading` snippet replaces it.
- `trailing` renders at the end, before the clear button.
- Neither is interactive unless the snippet puts something interactive
  there. Pressing non-interactive content focuses the input.
- Long text scrolls inside the box; it never pushes leading or trailing
  content out.

### Length limit

The control enforces the limit itself: typing and pasting stop at it. The
native `maxlength` attribute is rendered only while the current value
fits. A value that is already longer (prefilled, or set from outside) plus
one user edit would make a native input invalid and block a native submit,
which the [field engine](../engines/field.md#no-browser-validation) rules
out. The native `minlength` attribute is never rendered, for the same
reason; a minimum length is validation, reported through `error`.

A value longer than `maxlength` that arrives from outside is shown as it
is and can be shortened; nothing can be added until it fits.

### Counter

- With `counter`, the number of characters is shown under the box. With
  `maxlength` it reads "12 / 80".
- Characters are counted as the browser counts them for `maxlength`, so the
  counter and the limit never disagree.
- The counter takes the invalid tone when the text is at the limit.

### Label placement

All five placements apply
([conventions §8](../../conventions.md#label-placement)). With `floating`:

- The label rests in the text's place while the input is empty and not
  focused, after the `icon` if there is one, and is floated otherwise.
- With a `leading` or `trailing` snippet the label is always floated, since
  it would collide with that content.
- The placeholder shows only while the label is floated.
- An autofilled or server-rendered value floats the label with no script.

### States

- `disabled`: not focusable, not editable, not submitted.
- `readonly`: focusable, text can be selected and copied, not editable, no
  clear button, submitted.
- `invalid`: the box takes the invalid style; the error is linked.

### Small screens and touch

- The `type` decides the on-screen keyboard. Set `enterkeyhint` to label
  its action key.
- The clear button has a hit area of at least 44 px on coarse pointers,
  within the box.
- The text size never drops below what stops iOS from zooming the page on
  focus.

## Keyboard

The native single-line text keys, plus:

| Key                | Action                                                                   |
| ------------------ | ------------------------------------------------------------------------ |
| `Enter`            | Commits. Inside a form it then submits the form, as a native input does. |
| `Tab`, `Shift+Tab` | Moves focus on; leaving commits. The clear button is skipped.            |

`Escape` is not used, so it reaches a surrounding popup or dialog.

## Accessibility

- A native text input; no role is added.
- Named by the label, described by the error, then the description, then
  the counter. `aria-required`, `aria-invalid` and `aria-readonly` reflect
  the state.
- The clear button has a name from config. It is reachable by pointer,
  touch and screen-reader navigation, not by `Tab`. No shortcut is exposed
  for it: with a keyboard, deleting the text is ordinary editing.
- The counter is read as part of the description when the field is
  focused. Reaching the limit is announced politely, once, through the
  [announcer](../engines/announcer.md).
- Icons are hidden from assistive technology.
- The placeholder is never the only label (development warning from the
  field engine when there is no name).

## Forms

- The `<input>` carries the `name`. What is shown is what is submitted, so
  no hidden input is needed.
- Submits the text exactly as typed. An empty field submits an empty
  string.
- `disabled` removes it from the submission; `readonly` does not.
- A form reset returns it to `defaultValue`, or to the text it mounted
  with, without firing `onvaluechange`.
- `required` sets `aria-required` and the marker only. No native
  constraint attribute is rendered, so the browser never shows a bubble or
  blocks a submit.
- Autofill works: `name` and `autocomplete` are on the visible input.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: the [field attributes](../engines/field.md#attributes)
(`data-field`, `data-label-placement`, `data-filled`, `data-invalid`,
`data-disabled`, `data-readonly`, `data-required`, `data-size`).

**Recipe** (`recipes.textInput`): `base`; `sizes.sm` / `md` / `lg`; and
`parts.control`, `parts.leading`, `parts.input`, `parts.trailing`,
`parts.clear`, `parts.counter`.

Shared recipes: the frame comes from `field`, the box from `control`, so
every box control matches.

**Component tokens**: none. Height, padding, text and icon size come from
the control-size tokens.

## Configuration

- `defaults.TextInput` — default props.
- Labels: `labels.textInput.clear` ("Clear"), `counter`
  (`(count, limit?) => string`, "12 / 80" or "12"), `limitReached`
  ("Character limit reached").
- Icons: `close`.

## Usage sketches

```svelte
<TextInput label="Full name" bind:value={name} name="name" autocomplete="name" required />

<TextInput
  label="Work email"
  type="email"
  bind:value={email}
  description="We only use it for invoices"
  error={errors.email}
/>

<TextInput label="Title" bind:value={title} maxlength={80} counter clearable />
```

```svelte
<!-- Leading content, inline -->
<TextInput label="Website" type="url" bind:value={site}>
  {#snippet leading()}https://{/snippet}
</TextInput>

<!-- The same snippet passed as an attribute -->
{#snippet protocol()}https://{/snippet}
<TextInput label="Website" type="url" bind:value={site} leading={protocol} />
```

```svelte
<!-- Validate when the user is done, not on every key -->
<TextInput label="Username" bind:value={username} onvaluecommit={checkAvailability} />
```

## Decisions

- **Renamed from `Input`** (D9), and narrowed. v0's `Input` took twelve
  native types including `number`, `date` and `password`; each of those is
  now its own component with its own value type and no browser-drawn UI.
- **`type` is a hint, never a validating input type.** A native
  `type="email"` shows a browser bubble and blocks a native submit, which
  the conventions rule out. `inputmode` gives the same keyboard.
- **No `pattern`, `min`, `max`, `list`.** They either validate natively or
  draw browser UI. Validation arrives through `error`; suggestions are a
  `Combobox`.
- **`clearable` defaults to `false`.** Most text fields are short; a clear
  button on each is noise.
- **`counter` is a prop of its own**, outside the shared vocabulary. A
  limit without a visible count is common (a postal code), so `maxlength`
  alone does not imply it.
- **`maxlength` is enforced by the control, and `minlength` is never
  rendered.** Both native attributes are constraint attributes: an input
  whose value is too long after a user edit, or too short, is invalid and
  silently blocks a native submit. The field engine's rule against
  browser validation therefore covers them too.
- **No `Escape` to clear.** In a dialog or popover, `Escape` must keep
  meaning "close".
- **Commit only when changed.** A forms layer that validates on commit
  should not flag a field the user merely tabbed through.
- **No trimming.** Changing what the user typed is the consumer's call.
- Carried over from v0: rest props reach the `<input>`, and `value` has no
  fallback so `bind:value` works with an undefined variable.

## Acceptance checklist

- [ ] Renders label, box, error and description per the field contract;
      the `id` lands on the `<input>`.
- [ ] `bind:value` works both ways, including from `undefined`.
- [ ] `onvaluechange` fires for typing, paste, cut, drop, autofill and
      clear, and not for changes made through the prop.
- [ ] `onvaluecommit` fires on `Enter` and blur only when the text changed
      since the last commit, and before a form's submit.
- [ ] Each `type` renders the documented attributes; none renders a
      validating native type; consumer attributes win.
- [ ] No browser validation bubble appears and a native submit is never
      blocked, with any combination of props, in all three engines.
- [ ] Clear button: shown and hidden as specified, empties the text,
      returns focus, is not a tab stop.
- [ ] `icon`, `leading` and `trailing` render in the box; pressing them
      focuses the input.
- [ ] `counter` with and without `maxlength`; the limit is announced once.
- [ ] A prefilled value longer than `maxlength` can be shortened and never
      blocks a native submit; `minlength` is never rendered.
- [ ] Every label placement; `floating` rests and floats as specified,
      including with an icon, with `leading`, autofilled, and
      server-rendered with a value.
- [ ] `disabled` and `readonly` behave per the conventions table.
- [ ] Submits its text, an empty string when empty; form reset restores
      the reset target.
- [ ] Same height as `Button` and `Select` at each size; light and dark;
      both densities.
- [ ] Server-renders with its value; hydrates without warnings.

## Open questions

| #   | Question                                                                               | Leaning                                                              |
| --- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| TX1 | Should `type="email"` and `type="url"` set a default `autocomplete`?                   | No. A wrong autofill is worse than none; it is one attribute to add. |
| TX2 | Should there be input masking (a fixed pattern such as a phone or card number format)? | Not in 1.0. It is a component of its own if a project needs it.      |
