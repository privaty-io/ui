# TagsInput

Status: Built (2026-12-03) · Tier 1.0 · Phase 4 · v0: new

## Purpose

Type a list of short values: e-mail recipients, keywords, labels, allowed
domains. Each value becomes a [`Tag`](./tag.md) in the box as soon as it is
entered. The values are free text; the control suggests nothing.

Use something else when:

| Need                                      | Use                                |
| ----------------------------------------- | ---------------------------------- |
| Choosing several values from a known list | [`MultiSelect`](./multi-select.md) |
| One line of free text                     | [`TextInput`](./text-input.md)     |
| Long text, or values with line breaks     | [`Textarea`](./textarea.md)        |

## Anatomy

`TagsInput` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts
(`field.label`, `field.marker`, `field.error`, `field.description`) plus:

| Part        | `data-ui`             | Element          | Notes                                                                                                                                                   |
| ----------- | --------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Root        | `tags-input`          | `<div>`          | The field wrapper. Takes `class`.                                                                                                                       |
| Control     | `tags-input.control`  | `<div>`          | The box. Grows in height as tags wrap.                                                                                                                  |
| Leading     | `tags-input.leading`  | wrapper          | The `icon`, or the `leading` snippet.                                                                                                                   |
| Content     | `tags-input.content`  | `<div>`          | The area the tags and the input wrap in.                                                                                                                |
| Tags        | `tags-input.tags`     | `<ul>`           | One `<li>` holding a [`Tag`](./tag.md) per value. It has no box of its own: the tags and the input are in one flow. Rendered only while there is a tag. |
| Values      | —                     | `<span>`         | The tags as one text, for assistive technology only. It describes the input.                                                                            |
| Input       | `tags-input.input`    | `<input>`        | Where the next value is typed. The target element. Flows after the last tag.                                                                            |
| Trailing    | `tags-input.trailing` | wrapper          | The `trailing` snippet.                                                                                                                                 |
| Clear       | `tags-input.clear`    | `<button>`       | Only when `clearable` and there is at least one tag.                                                                                                    |
| Form inputs | —                     | `<input hidden>` | One per value, when `name` is given.                                                                                                                    |

## API

### Types

```ts
type TagsInputRejectReason = "duplicate" | "limit" | "invalid";
```

### Props

Rest props go to the `<input>`. The props type extends
`HTMLInputAttributes`, minus the redefined names and the attributes that
belong to other input types.

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `placeholder`, `icon`, `leading`, `trailing`,
`class`, `classes`, `ref`.

**Redefined HTML names**: `value` (a list of strings, not the input's
text), `size` (the shared `Size`).

**Its own:**

| Prop              | Type                                                                                                                               | Default       | Notes                                                                                                                               |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `value`           | `string[]`                                                                                                                         | `[]`          | Bindable. In the order the tags were added. `undefined` is read as `[]`.                                                            |
| `defaultValue`    | `string[]`                                                                                                                         | initial value | Reset target.                                                                                                                       |
| `separators`      | `readonly string[]`                                                                                                                | `[","]`       | Characters that end a tag while typing, in addition to `Enter`. Pasted text is also split on them.                                  |
| `normalize`       | `(text: string) => string \| null`                                                                                                 | trims         | Turns what was typed into the tag to add, or returns `null` to refuse it. The default trims whitespace and refuses an empty result. |
| `allowDuplicates` | `boolean`                                                                                                                          | `false`       | Whether a value already in the list can be added again.                                                                             |
| `maxTags`         | `number`                                                                                                                           | —             | The most tags the control accepts.                                                                                                  |
| `clearable`       | `boolean`                                                                                                                          | `true`        | Shows the button that removes every tag.                                                                                            |
| `classes`         | field parts (`label`, `marker`, `description`, `error`) plus `control`, `leading`, `content`, `tags`, `input`, `trailing`, `clear` | —             |                                                                                                                                     |
| `ref`             | `HTMLInputElement \| null`                                                                                                         | `null`        | Bindable.                                                                                                                           |

### Snippets

| Snippet    | Argument  | Notes                                                       |
| ---------- | --------- | ----------------------------------------------------------- |
| `tag`      | `{ tag }` | The content of one tag. The tag and its remove button stay. |
| `leading`  | —         | Content before the tags (field contract).                   |
| `trailing` | —         | Content after the input (field contract).                   |

### Callbacks

| Callback        | Arguments                                   | Notes                                                                               |
| --------------- | ------------------------------------------- | ----------------------------------------------------------------------------------- |
| `onvaluechange` | `(value, { action, tags })`                 | `action` is `"add"`, `"remove"` or `"clear"`; `tags` are the ones added or removed. |
| `onvaluecommit` | `(value, { action, tags })`                 | Fires together with each change: a tag is either in the list or not.                |
| `onreject`      | `(text, { reason: TagsInputRejectReason })` | A value was typed or pasted and not added. See [Refusals](#refusals).               |

Native handlers (`oninput`, `onkeydown`, `onpaste`, …) reach the `<input>`.

### Exported methods

| Method    | Notes              |
| --------- | ------------------ |
| `focus()` | Focuses the input. |

## Behavior

### Adding

The text in the input is a draft; it is not part of `value` until it
becomes a tag. A draft becomes a tag when:

- `Enter` is pressed,
- one of the `separators` is typed,
- the control is left (so a typed value is never silently left out of a
  form). Focus on one of its tags, and a press on a remove button, on the
  clear button or on an empty part of the box, is not leaving it,
- text is pasted: it is split on the separators, line breaks and tabs, and
  every piece is added in order.

Each piece goes through `normalize`, then the duplicate and limit checks.
What passes is appended to `value` and the input is emptied.

Left by a press, the control takes the draft when the press ends, and
before the click. A new tag can wrap and make the box a line taller, and a
button under it that moved while the pointer was down would not be clicked.
A form that the button submits has the tag.

### Refusals

A piece that is not added is reported through `onreject`, and is never
dropped silently: the user is told why, in text.

- If the consumer passes `error`, that is what is shown; the control adds
  nothing of its own.
- Otherwise the control shows a default message for the reason, from
  config labels, in its error slot, and announces it with the field's
  label through the [announcer](../engines/announcer.md). The message
  stays until the next edit of the draft or of the tags. It is a message
  only: the field is not marked `invalid` by it.

The reasons:

| Reason      | When                                                                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `invalid`   | `normalize` returned `null` or an empty string. An empty or all-whitespace draft is dropped silently, before `normalize` is asked, and is not reported. |
| `duplicate` | The value is already in the list and `allowDuplicates` is off. Comparison is exact, after `normalize`.                                                  |
| `limit`     | The list already holds `maxTags` tags.                                                                                                                  |

Refused text stays in the input so it can be corrected, without the space
around it. After a paste, the pieces that were refused stay, joined by the
first separator; each is reported through `onreject`, and the message is
the one for the first. A separator that is left in the input this way ends
nothing while the text is corrected: the text is split again when it is
added.

### Removing

- Each tag's remove button removes that tag. Pressed with a pointer it
  takes no focus: focus stays where it was, and on a touch screen no
  keyboard comes up for it.
- `Backspace` in an empty input removes the last tag.
- The clear button removes every tag and keeps focus in the input.
- Removing never changes the draft.

### The box

- Tags and the input flow on one line and wrap onto more lines when they
  run out of room. The box grows; its minimum height is the control height
  of its size, so an empty or short one lines up with other controls.
- The input takes the rest of the current line and never shrinks below a
  usable width: when the line is full it moves to the next.
- A long tag is cut off with an ellipsis, as `Tag` defines.
- The `placeholder` is shown only while there are no tags and no draft.
- Pressing an empty part of the box focuses the input.

### States

- `disabled`: not focusable; tags are dimmed and have no remove buttons;
  not submitted.
- `readonly`: the input is focusable and read-only; nothing can be added
  or removed; tags have no remove buttons; is submitted.
- `invalid`: the box takes the invalid style; the error text is linked.
- Floating label: rests in the box while there are no tags, no draft and
  no focus; floated otherwise. Under it the tags and the input are lower
  than elsewhere (`control height − 0.75rem`) and start below the label's
  line, so no tag reaches into the label.

### Small screens and touch

No popup, so nothing changes shape. `Enter` on the on-screen keyboard adds
the draft (`enterkeyhint="done"`); separators typed on it work as on a
physical keyboard. Remove buttons keep a 44 px hit area on coarse pointers.

## Keyboard

**In the input**

| Key                   | Action                                                                                                                                                                 |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Enter`               | With a draft: adds it. With an empty input: submits the owning form, as a text input does ([field engine](../engines/field.md#form-participation)).                    |
| A separator character | Adds the draft. The character is not inserted.                                                                                                                         |
| `Backspace`           | With an empty input: removes the last tag. Otherwise edits the draft.                                                                                                  |
| `ArrowLeft`           | With the cursor at the start: moves focus to the last tag. Where text runs from right to left it is `ArrowRight`, and the arrows on a tag are the other way round too. |
| `Tab`, `Shift+Tab`    | Adds the draft and moves focus on.                                                                                                                                     |
| `Escape`              | With a draft: empties it, and the key is consumed. With an empty input: not handled, so it reaches whatever contains the field (a dialog closes).                      |

**On a tag** (reached with `ArrowLeft` from the input)

| Key                                     | Action                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------ |
| `ArrowLeft`, `ArrowRight`               | Previous or next tag. `ArrowRight` on the last tag returns to the input. |
| `Home`, `End`                           | First tag; back to the input.                                            |
| `Backspace`, `Delete`, `Enter`, `Space` | Removes the tag. Focus returns to the input.                             |
| Printable characters                    | Return to the input and type there.                                      |

The input is the control's one tab stop. Tags and the clear button are not
tab stops. While focus is on a tag the ring is drawn around the whole tag.

## Accessibility

- The input is a text field named by the field label and described by the
  error, the description and the values it holds: `aria-describedby`
  includes the id of a hidden text that lists the tags (`{id}-values`), so
  focusing the field reads the values, not just an empty text field. It is
  not the list itself, which would read every remove button as well. `aria-required`, `aria-invalid` and
  `aria-readonly` reflect the state.
- The tags are a list (`<ul>`) named from config. Focus on a tag is focus
  on its remove button, which is named "Remove" plus the tag's text
  ([`Tag`](./tag.md#accessibility)), so each stop says what `Backspace`
  will remove.
- Each tag added or removed is announced politely
  (`labels.tagsInput.added`, `removed`) through the
  [announcer](../engines/announcer.md); a paste that adds several
  announces the count, and the clear button announces `cleared`.
- The clear button has a name from config. It is not a tab stop:
  `Backspace` repeated does the same from the keyboard. It stays reachable
  by pointer, touch and screen-reader navigation.
- A refusal is shown and announced: the consumer's `error` when one is
  set, else the control's default message for the reason
  ([Refusals](#refusals)). A value that silently fails to appear would
  leave a screen-reader user with no feedback at all.
- There is no ARIA pattern for this control; it combines a text field with
  a list of removable items, with the arrow-key reach described above.

## Forms

- With a `name`, one hidden input per tag carries its text, in order, all
  under the same name, so `FormData.getAll(name)` returns them. No tags
  submits nothing ([field engine](../engines/field.md#form-participation)).
- The draft is not submitted. It becomes a tag on blur and on `Enter`, so
  by the time a submit button is pressed it already has.
- `disabled` removes it from the submission; `readonly` does not.
- A form reset returns it to `defaultValue`, or to the value it mounted
  with, and empties the draft.
- `required` sets `aria-required` and the marker; an empty required
  control is reported through `error` by whatever validates the form.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: the [field attributes](../engines/field.md#attributes);
`data-filled` while there is a tag or a draft.

**Recipe** (`recipes.tagsInput`): `base`; `sizes.sm` / `md` / `lg`;
`parts.control`, `leading`, `content`, `tags`, `input`, `trailing`, `clear`.

Shared recipes: `field`; `control` for the box. Tags are `Tag` components
and take their skin from `recipes.tag`.

**Component tokens**: `--ui-tags-input-gap` (between tags),
`--ui-tags-input-min-input-width`.

## Configuration

- `defaults.TagsInput` — default props: `labelPlacement`, `size`,
  `clearable`, `separators`.
- Labels: `labels.tagsInput.tags` ("Entered values", the list's name),
  `clear` ("Clear all"), `added` (`(tag) => tag + " added"`), `removed`
  (`(tag) => tag + " removed"`), `addedCount`
  (`(count) => count + " added"`), `cleared` ("All values removed"), and
  the default refusal messages
  `rejectedInvalid` ("That value is not allowed"), `rejectedDuplicate`
  ("Already added") and `rejectedLimit`
  (`(max) => "No more than 5 values"`). Remove buttons use
  `labels.tag.remove`.
- Icons: `close`.

## Usage sketches

```svelte
<TagsInput label="Keywords" bind:value={keywords} name="keywords" />

<!-- E-mail addresses: lower-cased, checked, refusals shown as the field's error -->
<TagsInput
  label="Invite"
  placeholder="name@example.com"
  bind:value={emails}
  separators={[",", ";", " "]}
  maxTags={20}
  normalize={(text) => (isEmail(text.trim()) ? text.trim().toLowerCase() : null)}
  onreject={(text, { reason }) => (error = messageFor(reason, text))}
  onvaluechange={() => (error = undefined)}
  {error}
/>
```

```svelte
<!-- Custom tag content, inline; or pass tag={domainTag} -->
<TagsInput label="Allowed domains" bind:value={domains}>
  {#snippet tag({ tag })}
    <GlobeIcon class="size-3" /> {tag}
  {/snippet}
</TagsInput>
```

## Decisions

- **Free text only.** The moment values come from a list it is a
  `MultiSelect`; mixing typed and suggested values in one control is a
  different, larger component that 1.0 does not need.
- **The box wraps and grows**, unlike `MultiSelect`'s one-line box with an
  overflow count. Here the tags are what the user is editing; hiding some
  behind "+3" would hide their own input. It is the same exception to
  "same size, same height" that `Textarea` has.
- **The draft becomes a tag on blur.** Otherwise the last thing typed is
  missing from the form with nothing to show why.
- **Refusals are a callback, with a default message when nobody else
  says anything.** What to say about a duplicate or a bad address is the
  application's wording and belongs in `error`, so a consumer's `error`
  always wins. But the control detects these cases itself, and a value
  that just fails to appear, with no text and no announcement, fails error
  identification (WCAG 3.3.1). So without an `error` the control shows and
  announces a default message from config.
- **`Escape` is consumed only when it does something.** With an empty
  draft it must reach a surrounding dialog.
- **`normalize` does both cleaning and checking.** One function that
  returns the tag or `null` covers trimming, lower-casing and "is this an
  e-mail address" without a second prop.
- **`maxTags` exists, although `MultiSelect` has no such prop.** There, a
  cap is pure validation of a choice. Here the control would otherwise
  keep turning text into tags that the form will refuse.
- **`value` is the list, the draft is not exposed.** A bindable for the
  text being typed has no use without suggestions; native `oninput`
  reaches the input for anyone who needs it.
- **Arrow keys reach the tags; `Tab` does not.** One tab stop for the
  control, with every tag still removable from the keyboard.
- **`clearable` defaults to `true`**, as on `MultiSelect`, which it
  resembles more than `TextInput`.
- **New names**: `separators`, `normalize`, `allowDuplicates`, `maxTags`,
  `onreject` and the `tag` snippet are outside the shared vocabulary; each
  names what it holds or turns on. `onreject` is shared with `FileInput`.

Corrections made while building (D30):

- **A part `tags-input.content`** holds the tags and the input, and is
  what wraps. The `<ul>` has no box (`display: contents`), so the input
  flows after the last tag on the same line, and it says `role="list"`
  itself: a list without a box or its markers is not always one to
  assistive technology.
- **The input is described by a text, not by the list.** A description
  that points at the `<ul>` reads "Remove" for every tag.
- **The draft is taken when the control is left**, not when the input
  loses focus. Focus on a tag is still in the control. That is what keeps
  "removing never changes the draft" true with the keyboard.
- **Left by a press, it is taken as the press ends.** Found with a real
  mouse against the playground, in all three browsers: the new tag wrapped,
  the box grew by a line under the pointer that was still down, and the
  Submit button below was never clicked. A finger is lifted before focus
  moves (its tap is made into mouse events afterwards), so the end of a
  press is the mouse's as well as the pointer's.
- **A press in the box takes no focus from the input**: on a remove
  button, on the clear button, on a tag, on an empty part. A control of
  the consumer's own in `leading` or `trailing` keeps its press.
- **A separator is caught before it is inserted** (`beforeinput`). A
  keyboard that composes is caught after, where the text has one piece
  more than it had.
- **`normalize` returning an empty string refuses**, as `null` does. An
  empty tag is none.
- **The control starts watching whether the keyboard is in use**, which
  the layers engine otherwise does when a layer first opens. Focus that an
  arrow key moves to a tag shows its ring on a page that never opened one.
- **`autocomplete="off"` by default.** A browser's list of earlier entries
  over a field whose `Enter` adds a tag is in the way. Rest props can set
  another value.
- **Tags under a floating label are lower.** At the height they have
  elsewhere they reached into the label's line and touched its text. The
  same holds in `MultiSelect`.
- **The default message leaves `invalid` alone.** It goes into the field's
  error slot; `data-invalid` and `aria-invalid` are the consumer's, through
  `error` or `invalid`.
- **A form that is submitted from script while the input has focus does
  not take the draft.** Nothing was left. `Enter` and a press on a button
  both take it first.

Not verified, and why:

- **A screen reader.** What Chromium's accessibility tree says was read:
  the input is a text box named by the label and described by the
  description and the values, the list is named, and a remove button is
  "Remove" plus the tag. How a screen reader speaks that was not heard.
- **An on-screen keyboard.** `enterkeyhint`, and a separator typed on a
  keyboard that composes, were not tried on a phone. A tap on a remove
  button and on Submit were tried with Chromium's emulated finger only.

## Acceptance checklist

- [x] Renders label, box, error and description per the field contract;
      the `id` lands on the input.
- [x] `Enter`, each separator, blur and paste turn the draft into tags;
      paste splits on separators, line breaks and tabs.
- [x] `normalize` transforms and refuses; the default trims and drops
      empty drafts silently.
- [x] Duplicates and `maxTags` are refused; refused text stays in the
      input; `onreject` reports the text and the reason; the consumer's
      `error` is shown when set, otherwise the default message for the
      reason is shown and announced, and cleared by the next edit.
- [x] Focusing the input reads the tags it already holds.
      (The wiring is tested. Heard on GitHub's runners on 2026-12-05, under
      VoiceOver with WebKit and NVDA with Chromium and with Firefox:
      "Keywords, edit, Separate them with a comma design, tokens", and "alpha
      added" and "beta removed" as the list changes.)
- [x] `Escape` with a draft empties it and stays in a surrounding dialog;
      with an empty input it closes the dialog.
- [x] `Backspace` in an empty input removes the last tag; the clear button
      removes all; remove buttons remove one.
- [x] Both key tables behave as written; the control is one tab stop.
- [x] `bind:value` works both ways, including from `undefined`; the
      component writes `[]`, never `null`.
- [x] `onvaluechange` and `onvaluecommit` fire together for user changes
      only, with the action and the tags.
- [x] The box wraps and grows; an empty one is as tall as a `TextInput` of
      the same size.
- [x] `disabled` and `readonly` behave per the conventions table; neither
      shows remove buttons.
- [x] Hidden inputs: one per tag, in order; none when empty; the draft is
      not submitted; reset restores the reset target.
- [x] `Enter` with an empty input submits the form; with a draft it does
      not.
- [x] Additions and removals are announced; a tag reached with the arrow
      keys reads "Remove" plus its text. (The name, not a screen reader.)
- [x] Floating label rests only when there are no tags, no draft and no
      focus.
- [x] Light and dark; both densities; 44 px remove buttons on coarse
      pointers. (The coarse pointer is Chromium's emulated one.)
- [x] A press on a button under the box arrives although the draft's tag
      makes the box taller, with a mouse in the three browsers and with
      Chromium's emulated finger. (Not tried on a phone.)

## Open questions

| #    | Question                                                                   | Leaning                                                                                    |
| ---- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| TGI1 | Should a tag be editable in place (press it to turn it back into a draft)? | Not in 1.0. Remove and retype. Add it if e-mail-style inputs turn out to need it.          |
| TGI2 | Should the control accept suggestions, becoming a free-text `MultiSelect`? | No. Specify that as its own component (or a `MultiSelect` option) when a project needs it. |
| TGI3 | Should the draft be added on blur by default, or only with a prop?         | By default. A prop to turn it off can be added if a flow needs to discard on blur.         |
