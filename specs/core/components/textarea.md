# Textarea

Status: Built (2026-12-02) · Tier 1.0 · Phase 2 · v0: `Textarea`, reworked

## Purpose

Free text over several lines: a comment, a description, a message. The box
grows with what is typed.

Use something else when:

| Need                                | Use                                                  |
| ----------------------------------- | ---------------------------------------------------- |
| One line of text                    | [`TextInput`](./text-input.md)                       |
| Formatted text (bold, lists, links) | Not in core; wrap an editor in [`Field`](./field.md) |
| Code                                | Not in core                                          |

## Anatomy

`Textarea` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts
(`field.label`, `field.marker`, `field.error`, `field.description`) plus:

| Part    | `data-ui`          | Element      | Notes                                                       |
| ------- | ------------------ | ------------ | ----------------------------------------------------------- |
| Root    | `textarea`         | `<div>`      | The field wrapper. Takes `class`.                           |
| Control | `textarea.control` | `<div>`      | The box: border, background, focus ring.                    |
| Input   | `textarea.input`   | `<textarea>` | The target element.                                         |
| Counter | `textarea.counter` | `<div>`      | Only when `counter`. Under the box, at the end of the line. |

## API

### Types

None.

### Props

Rest props go to the `<textarea>`. The props type extends
`HTMLTextareaAttributes`, minus the redefined names.

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `placeholder`, `class`, `classes`, `ref`.

Not taken: `icon`, `leading`, `trailing` (see Decisions).

**Redefined HTML names**: `value` (a string, bindable). `required` is the
field contract's prop and is not rendered as the native attribute. `rows`
keeps its HTML name and gains a meaning: the smallest height.

**Its own:**

| Prop           | Type                                                                                       | Default       | Notes                                                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------ | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`        | `string`                                                                                   | `""`          | Bindable. `undefined` is read as empty; the component writes `""`.                                                                                          |
| `defaultValue` | `string`                                                                                   | initial value | Reset target.                                                                                                                                               |
| `rows`         | `number`                                                                                   | `3`           | Lines shown when empty. The box never gets shorter than this.                                                                                               |
| `maxRows`      | `number`                                                                                   | `10`          | Lines after which the box stops growing and scrolls.                                                                                                        |
| `maxlength`    | `number`                                                                                   | —             | Typing and pasting stop at the limit. Enforced by the control, as on [`TextInput`](./text-input.md#length-limit); the native `minlength` is never rendered. |
| `counter`      | `boolean`                                                                                  | `false`       | Shows the character count; with `maxlength`, as "count / limit".                                                                                            |
| `classes`      | field parts (`label`, `marker`, `description`, `error`) plus `control`, `input`, `counter` | —             |                                                                                                                                                             |
| `ref`          | `HTMLTextAreaElement \| null`                                                              | `null`        | Bindable.                                                                                                                                                   |

### Snippets

None of its own. `label` and `description` accept a snippet.

### Callbacks

| Callback        | Arguments                      | Notes                                                         |
| --------------- | ------------------------------ | ------------------------------------------------------------- |
| `onvaluechange` | `(value, { reason: "input" })` | On every edit.                                                |
| `onvaluecommit` | `(value, { reason: "blur" })`  | When focus leaves, if the text changed since the last commit. |

Native handlers reach the `<textarea>` untouched.

### Exported methods

| Method    | Notes                 |
| --------- | --------------------- |
| `focus()` | Focuses the textarea. |

## Behavior

### Growing

- The box is as tall as its text, never shorter than `rows` lines and
  never taller than `maxRows` lines. Past `maxRows` the text scrolls inside
  the box.
- It grows and shrinks as text is typed, pasted, deleted or set through
  `value`, and when the box's width changes.
- `maxRows` equal to `rows` gives a fixed height.
- There is no manual resize handle. Height follows content.
- **Two paths, one behavior.** Where the browser can size a text area to
  its content in CSS, that is used. Elsewhere the height is set from
  script by measuring the content. Both obey `rows` and `maxRows` the same
  way and pass the same tests
  ([conventions §15](../../conventions.md#15-platform-and-dependencies)).
- Growing never moves the page's scroll position; the cursor stays where
  it is on screen.
- A one-row textarea (`rows={1}`) is exactly as tall as a `TextInput` of
  the same size.

### Change and commit

- `value` is written, and `onvaluechange` fires, on every edit.
- `Enter` inserts a line break, so it cannot commit. `onvaluecommit` fires
  only when focus leaves, and only if the text changed since the last
  commit.
- Sending on `Ctrl+Enter` or `Cmd+Enter` (a chat box) is the consumer's:
  handle `onkeydown`.
- The component never trims or alters the text.

### Counter

As on [`TextInput`](./text-input.md#counter): the character count under the
box, "12 / 500" with `maxlength`, counted as the browser counts, in the
invalid tone at the limit.

### Label placement

All five placements apply. With `floating` the label is **always floated**:
a multi-line box has no single line for a label to rest on, and text that
starts on the first line would run under it. The placeholder is therefore
always available.

With `start` and `end` the label aligns with the first line of text, not
with the middle of the box.

### States

- `disabled`: not focusable, not editable, not submitted.
- `readonly`: focusable, selectable, scrollable, not editable, submitted.
  It still sizes to its content.
- `invalid`: the box takes the invalid style; the error is linked.

### Small screens and touch

- The box scrolls internally past `maxRows`; a scroll that reaches its end
  continues to the page.
- The text size never drops below what stops iOS from zooming on focus.

## Keyboard

The native multi-line text keys, including:

| Key                | Action                                                                  |
| ------------------ | ----------------------------------------------------------------------- |
| `Enter`            | Inserts a line break.                                                   |
| `Tab`, `Shift+Tab` | Moves focus on; leaving commits. `Tab` does not insert a tab character. |

`Escape` is not used.

## Accessibility

- A native `<textarea>`; no role is added. It is announced as a multi-line
  text field.
- Named by the label, described by the error, then the description, then
  the counter. `aria-required`, `aria-invalid` and `aria-readonly` reflect
  the state.
- Reaching `maxlength` is announced politely, once, through the
  [announcer](../engines/announcer.md).
- Growing causes no announcement.

## Forms

- The `<textarea>` carries the `name`; no hidden input.
- Submits the text as typed (line breaks as the browser normalizes them).
  An empty field submits an empty string.
- `disabled` removes it from the submission; `readonly` does not.
- A form reset returns it to `defaultValue`, or to the text it mounted
  with, and the box resizes to match.
- `required` sets `aria-required` and the marker only.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: the [field attributes](../engines/field.md#attributes).

**Recipe** (`recipes.textarea`): `base`; `sizes.sm` / `md` / `lg`; and
`parts.control`, `parts.input`, `parts.counter`.

Shared recipes: `field` for the frame, `control` for the box. `size` sets
the text size and padding; the height comes from the rows.

**Component tokens**: none.

## Configuration

- `defaults.Textarea` — default props.
- Labels: `labels.textarea.counter` (`(count, limit?) => "12 / 500"`, or
  `"12"` without a limit), `limitReached` ("Character limit reached").
- Icons: none.

## Usage sketches

```svelte
<Textarea label="Description" bind:value={description} name="description" />

<Textarea
  label="Message"
  bind:value={message}
  rows={2}
  maxRows={6}
  maxlength={500}
  counter
  error={errors.message}
/>

<!-- Fixed height -->
<Textarea label="Notes" bind:value={notes} rows={5} maxRows={5} />
```

## Decisions

- **Grows by default.** v0's textarea had the browser's fixed height and
  resize handle, which is wrong for both a one-line reply and a long note.
- **`rows` and `maxRows` instead of a resize handle.** A dragged height is
  lost on the next render and fights the growing.
- **Floating label supported, always floated.** v0 refused `floating` on
  `Textarea`, which made it unusable as a form-wide default. Pinning the
  label keeps the placement available with no awkward resting state (D11).
- **No `icon`, `leading` or `trailing`.** Other box controls have them. In
  a box that grows there is no sensible place for them: beside the first
  line, the last, or the middle.
- **Commit on blur only.** `Enter` belongs to the text.
- **`Tab` leaves the field.** Trapping `Tab` to insert a tab character
  fails keyboard users.
- Carried over from v0: rest props reach the `<textarea>`; `value` has no
  fallback.

Settled or corrected while building (2026-12-02):

- **Which browsers size a text area in CSS.** `field-sizing: content` is
  supported by the three test browsers (Chromium 159, Firefox 159, WebKit
  27.2). It shipped in Chrome and Edge 123, Safari 26.2 and Firefox 152
  ([caniuse](https://caniuse.com/mdn-css_properties_field-sizing),
  [Chrome](https://developer.chrome.com/docs/css-ui/css-field-sizing),
  [web.dev](https://web.dev/blog/web-platform-06-2026?hl=en)); older
  versions take the script path.
- **Both paths run the same tests.** The script path is forced by having
  `CSS.supports` answer no for the property; the component then also turns
  the CSS path off on its element.
- **The script path measures the text area unstretched.** The box keeps
  its height while the text is measured, so the page does not move. The
  first build let that height stretch the text area as well, and it never
  got shorter again. The tests of the script path found it.
- **`rows` and `maxRows` reach the styles as `--textarea-rows` and
  `--textarea-max-rows`** on the element. They are the component's own,
  not tokens.
- **The `rows` attribute is a guess for one case:** the lines the text is
  written in, between `rows` and `maxRows`. It is what a browser on the
  script path shows before the script has run. Everywhere else the styles
  decide the height.
- **Beside the box, the label stands at the first line of text**, not at
  the middle of a box that grows.
- **Text that is already over `maxlength`** is handled as on `TextInput`:
  nothing more is let in, and the native attribute is left out so that the
  field never fails validation.
- **The rounding that keeps the scrollbar inside the corners is the
  textarea's**, not that of a box that clips. Under a finger the box has a
  hit area that reaches out of it
  ([field engine](../engines/field.md#decisions)), and a box that clipped
  would cut it off.

## Acceptance checklist

- [x] Renders label, box, error and description per the field contract;
      the `id` lands on the `<textarea>`.
- [x] `bind:value` works both ways, including from `undefined`.
- [x] Grows and shrinks between `rows` and `maxRows` for typing, paste,
      deletion, a value set through the prop, and a width change; scrolls
      past `maxRows`.
- [x] `rows={1}` is as tall as a `TextInput` of the same size.
- [x] Growing does not scroll the page.
- [x] `onvaluechange` on every edit; `onvaluecommit` on blur only when
      changed; `Enter` inserts a line break and commits nothing.
- [x] `Tab` moves focus and inserts nothing.
- [x] `counter` with and without `maxlength`; the limit is announced once.
- [x] Every label placement; `floating` is always floated and the
      placeholder shows.
- [x] `disabled` and `readonly` behave per the conventions table.
- [x] Submits its text, an empty string when empty; form reset restores
      the reset target and the height.
- [x] No browser validation bubble; a native submit is never blocked.
- [x] Both growing paths (native and fallback) pass the same tests.
- [ ] Server-renders at a height that fits its value closely enough that
      hydration does not visibly jump. (On the CSS path no text area of
      the playground changes height when the page hydrates, in all three
      engines. The script path's guess cannot be seen there: every test
      browser takes the CSS path before any script runs.)

## Open questions

| #   | Question                                                                                   | Leaning                                                                                                                                                                          |
| --- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TA1 | The server cannot measure text. What height is rendered before hydration for a long value? | Estimate from the number of line breaks, clamped to `rows`..`maxRows`; where the browser sizes a textarea to its content natively there is nothing to estimate. Verify at build. |
