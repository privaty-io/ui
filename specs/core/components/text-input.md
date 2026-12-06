# TextInput

Status: Built (2026-12-02) · Tier 1.0 · Phase 2 · v0: `Input`, renamed and
narrowed to text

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
| `defaultValue` | `string`                                                                                                                   | initial value | Reset target only. It does not set the text shown at first; that is `value`.           |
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
reach the `<input>` untouched. Where the component listens too (`oninput`,
`onbeforeinput`, `onkeydown`, `onblur`), the consumer's handler runs first.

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
  cases only if the user changed the text, and it differs from what it was
  when they began. Tabbing through an untouched field commits nothing, and
  neither does leaving one whose text came through the prop.
- `Enter` commits before any form submission it causes. It commits
  whatever the consumer's `onkeydown` does: preventing the default there
  stops the form's submit, not the commit.
- While an input method is composing (accented characters, CJK input), the
  `Enter` that confirms the composition does not commit. WebKit sends that
  `Enter` after the composition has ended, marked only by key code 229, and
  it is left alone too.
- The component never trims or otherwise alters what was typed.
- The prop is the source of truth. When a binding refuses or changes what
  was typed (a setter that keeps digits only), the input shows what the
  binding holds, with the caret where it was.
- Text that is in the input when the page hydrates (typed early, or put
  back by the browser after a reload) is taken as the value, with one
  `onvaluechange` for it. A commit is owed for it like for any edit.

### Clear button

- Shown while `clearable`, the input has text, and it is neither disabled
  nor read-only.
- Pressing it empties the text, moves focus to the input, and fires
  `onvaluechange("", { reason: "clear" })`. The commit follows on blur or
  `Enter` like any other edit.
- It is not a tab stop: with a keyboard, text is cleared by deleting it.
- Pressing it does not take focus from an input that has it, so the input
  does not blur and commit the text that is about to go.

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
is and can be shortened; nothing can be added until it fits. While the text
fits, the native attribute is what stops typing and pasting. Text that is
too long has no native attribute, and the control refuses insertions itself
(in `beforeinput`) until it fits again.

### Counter

- With `counter`, the number of characters is shown under the box, at the
  end of the line the error and description start on. With `maxlength` it
  reads "12 / 80".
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
- An autofilled or server-rendered value floats the label with no script,
  and so does text typed before the page has hydrated. For that the input
  always has a placeholder, a blank one when none is given
  ([field engine](../engines/field.md#floating-labels)).

### States

- `disabled`: not focusable, not editable, not submitted. Dimmed.
- `readonly`: focusable, text can be selected and copied, not editable, no
  clear button, submitted. Drawn with a dashed border and no fill.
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
(`data-field`, `data-label-placement`, `data-filled`, `data-floated`,
`data-invalid`, `data-disabled`, `data-readonly`, `data-required`,
`data-size`), and `data-icon` when the box starts with the `icon`, which is
where a resting floating label makes room for it. The counter carries
`data-at-limit` when the text is at the limit.

**Recipe** (`recipes.textInput`): `base`; `sizes.sm` / `md` / `lg`; and
`parts.control`, `parts.leading`, `parts.input`, `parts.trailing`,
`parts.clear`, `parts.counter`.

Shared recipes: the frame comes from `field`, the box from `control`, so
every box control matches.

**Component tokens**: none. Height, padding, text and icon size come from
the control-size tokens.

## Configuration

- `defaults.TextInput` — default props: `labelPlacement`, `size`,
  `clearable`, `counter`.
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

Corrections made while building (D30):

- **`Enter` commits whatever the consumer's `onkeydown` does.** The field
  engine says a prevented `Enter` suppresses the submit; it did not say
  what happens to the commit. The text is settled either way.
- **`defaultValue` is only the reset target.** The props table gave its
  default as "initial value", which read as if it could set one.
- **Over-long text is limited in `beforeinput`.** The spec said the control
  enforces the limit itself and not how. The native attribute does it
  while the text fits.
- **The clear press does not take focus.** Without that, pressing clear in
  a focused input blurred it first, and the blur committed the text the
  press was about to remove.
- **A refused write is shown back.** With a binding that changes what is
  written, the input and the state would otherwise disagree.
- **Text entered before hydration is kept**, where Svelte would put the
  server's text back over it.
- **`data-floated`, `data-icon` and `data-at-limit`** are added to the
  styling hooks, and the read-only and disabled looks are stated.
- **`pattern`, `min`, `max`, `step`, `list`, `multiple`, `accept` and
  `checked` are excluded by the props type only.** Passed through a cast
  they are rendered; the component removes nothing a consumer forces in.
- **A commit is of what the user changed.** The control first compared a
  commit with the last text it had committed. A text that a script had set
  through the prop was then reported as a commit when the field was next
  left, though nobody had typed. It compares with the text the user began
  to change now, and forgets that when the field settles or is reset.
  `NumberInput` and the segment engine do the same. Found by the forms
  package on 2026-12-06: a value set with `setValue` opened the field's
  gate on the next `Tab` through it.

## Acceptance checklist

- [x] Renders label, box, error and description per the field contract;
      the `id` lands on the `<input>`.
- [x] `bind:value` works both ways, including from `undefined`.
- [x] `onvaluechange` fires for typing, paste, cut, drop, autofill and
      clear, and not for changes made through the prop.
- [x] `onvaluecommit` fires on `Enter` and blur only when the text changed
      since the last commit, and before a form's submit.
- [x] Each `type` renders the documented attributes; none renders a
      validating native type; consumer attributes win.
- [x] No browser validation bubble appears and a native submit is never
      blocked, with any combination of props, in all three engines.
- [x] Clear button: shown and hidden as specified, empties the text,
      returns focus, is not a tab stop.
- [x] `icon`, `leading` and `trailing` render in the box; pressing them
      focuses the input.
- [x] `counter` with and without `maxlength`; the limit is announced once.
- [x] A prefilled value longer than `maxlength` can be shortened and never
      blocks a native submit; `minlength` is never rendered.
- [ ] Every label placement; `floating` rests and floats as specified,
      including with an icon, with `leading`, autofilled, and
      server-rendered with a value. (All but autofilled are tested.
      Autofill cannot be triggered in a test browser.)
- [x] `disabled` and `readonly` behave per the conventions table.
- [x] Submits its text, an empty string when empty; form reset restores
      the reset target.
- [x] Same height as `Button` and `Select` at each size; light and dark; both
      densities. (`theme/sizes.svelte.test.ts`, for these and every other
      control that is a box.)
- [x] Server-renders with its value; hydrates without warnings.
- [x] Text typed before the page hydrates is kept, and its label floats.
      (Checked against the playground in all three engines.)
- [ ] The on-screen keyboard follows `type`, and iOS does not zoom on
      focus. (The attributes and the 16px minimum are tested; the
      keyboards need real devices.)

## Open questions

| #   | Question                                                                               | Leaning                                                              |
| --- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| TX1 | Should `type="email"` and `type="url"` set a default `autocomplete`?                   | No. A wrong autofill is worse than none; it is one attribute to add. |
| TX2 | Should there be input masking (a fixed pattern such as a phone or card number format)? | Not in 1.0. It is a component of its own if a project needs it.      |
