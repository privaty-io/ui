# SearchInput

Status: Built (2026-12-02) · Tier 1.0 · Phase 2 · v0: new

## Purpose

A text field for searching or filtering something else on the page: a
table, a list, a set of results. It has a search icon, a clear button, and
can show that results are being fetched.

It holds text and nothing more. What is searched, and when, is the
consumer's.

Use something else when:

| Need                                     | Use                            |
| ---------------------------------------- | ------------------------------ |
| Suggestions under the field to pick from | `Combobox`                     |
| Filtering the options of a select        | `Select` with `searchable`     |
| A list of commands found by typing       | `CommandPalette` (later tier)  |
| Plain text that is not a search          | [`TextInput`](./text-input.md) |

## Anatomy

`SearchInput` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts
(`field.label`, `field.marker`, `field.error`, `field.description`) plus:

| Part     | `data-ui`               | Element    | Notes                                                |
| -------- | ----------------------- | ---------- | ---------------------------------------------------- |
| Root     | `search-input`          | `<div>`    | The field wrapper. Takes `class`.                    |
| Control  | `search-input.control`  | `<div>`    | The box.                                             |
| Leading  | `search-input.leading`  | wrapper    | The search icon, or the `leading` snippet.           |
| Spinner  | `search-input.spinner`  | wrapper    | Takes the icon's place while `loading`.              |
| Input    | `search-input.input`    | `<input>`  | The target element.                                  |
| Trailing | `search-input.trailing` | wrapper    | The `trailing` snippet, for example a shortcut hint. |
| Clear    | `search-input.clear`    | `<button>` | Only when `clearable` and there is text.             |

## API

### Types

None.

### Props

Rest props go to the `<input>`. The props type extends
`HTMLInputAttributes` with the same omissions as
[`TextInput`](./text-input.md#props).

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `placeholder`, `leading`, `trailing`, `class`,
`classes`, `ref`.

Not taken: `type` (the component sets it).

**Redefined HTML names**: `size` (the shared `Size`), `value` (a string).

**Its own, or different here:**

| Prop           | Type                                                                                                                       | Default         | Notes                                                                               |
| -------------- | -------------------------------------------------------------------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------- |
| `value`        | `string`                                                                                                                   | `""`            | Bindable. The search text. `undefined` is read as empty; the component writes `""`. |
| `defaultValue` | `string`                                                                                                                   | initial value   | Reset target.                                                                       |
| `icon`         | `IconSource`                                                                                                               | config `search` | The leading icon.                                                                   |
| `clearable`    | `boolean`                                                                                                                  | `true`          | Shows a clear button while there is text.                                           |
| `loading`      | `boolean`                                                                                                                  | `false`         | Results for the current text are being fetched. See [Loading](#loading).            |
| `classes`      | field parts (`label`, `marker`, `description`, `error`) plus `control`, `leading`, `input`, `trailing`, `clear`, `spinner` | —               |                                                                                     |
| `ref`          | `HTMLInputElement \| null`                                                                                                 | `null`          | Bindable.                                                                           |

### Snippets

| Snippet    | Argument | Notes                                            |
| ---------- | -------- | ------------------------------------------------ |
| `leading`  | —        | Replaces the search icon.                        |
| `trailing` | —        | Content after the text, before the clear button. |

### Callbacks

| Callback        | Arguments                                 | Notes                                                |
| --------------- | ----------------------------------------- | ---------------------------------------------------- |
| `onvaluechange` | `(value, { reason: "input" \| "clear" })` | On every edit. Use it to filter as the user types.   |
| `onvaluecommit` | `(value, { reason: "enter" \| "clear" })` | On `Enter` and when cleared. Use it to run a search. |

### Exported methods

| Method    | Notes              |
| --------- | ------------------ |
| `focus()` | Focuses the input. |

## Behavior

### Change and commit

- `value` is written, and `onvaluechange` fires, on every edit.
- `onvaluecommit` fires:
  - on `Enter`, always, even if the text has not changed (run the search
    again);
  - when the text is cleared with the button or `Escape`, with `""`.
- It does not fire on blur. Tabbing away from a half-typed query must not
  start a search.
- The text is never trimmed or altered.

Two ways to use it follow from that: filter live from `onvaluechange` (a
short local list), or search on demand from `onvaluecommit` (a request to a
server).

### Clearing

- The clear button shows while `clearable`, there is text, and the field is
  neither disabled nor read-only.
- Pressing it, or pressing `Escape` in the input while there is text,
  empties the text, keeps focus in the input, and fires `onvaluechange`
  and `onvaluecommit` with `""` and `reason: "clear"`.
- `Escape` on an empty field is left alone, so it reaches a surrounding
  popup or dialog. In a popup, the first `Escape` clears and the second
  closes ([layers](../engines/layers.md#dismissal)).
- The clear button is not a tab stop; `Escape` is its key, exposed on the
  input through `aria-keyshortcuts`.

### Loading

- While `loading`, a spinner takes the place of the leading icon. Nothing
  shifts.
- The field stays fully usable: typing, clearing and committing all work.
  `loading` here says "results are on their way", not "this control is
  busy". This differs from the
  [general meaning of `loading`](../../conventions.md#disabled-readonly-and-loading);
  see Decisions.
- The spinner appears after the `--ui-delay-spinner` delay, so a fast
  response does not flicker.

### Label placement

All five placements apply, and a search field needs a label like any other
control. Most search fields set `labelPlacement="hidden"` and rely on the
icon and placeholder visually.

With `floating`, the label rests after the icon while the field is empty
and unfocused, and is floated otherwise. With a `trailing` snippet it is
always floated.

### States

- `disabled`: not focusable, not editable, not submitted.
- `readonly`: focusable, selectable, not editable, no clear button,
  `Escape` does not clear, submitted.
- `invalid`: the box takes the invalid style; the error is linked.

### Small screens and touch

- The on-screen keyboard shows a search action key (`enterkeyhint="search"`).
- The clear button has a hit area of at least 44 px on coarse pointers.

## Keyboard

The native single-line text keys, plus:

| Key                | Action                                                                   |
| ------------------ | ------------------------------------------------------------------------ |
| `Enter`            | Commits. Inside a form it then submits the form, as a native input does. |
| `Escape`           | With text: clears and commits `""`. Without text: not handled.           |
| `Tab`, `Shift+Tab` | Moves focus on. The clear button is skipped. Does not commit.            |

## Accessibility

- The input has `role="searchbox"`. It renders as a plain text input with
  `inputmode="search"`; the browser's own search-field decorations are not
  used.
- The component is not a `search` landmark. A landmark belongs around the
  whole search area (the field and its results) and is the project's to
  place, once per region.
- Named by the label, described by the error and then the description.
- While `loading`, the input has `aria-busy="true"`.
- The clear button has a name from config; reachable by pointer, touch and
  screen-reader navigation.
- The search icon and spinner are hidden from assistive technology.
- Announcing how many results were found is the consumer's, next to the
  results, with [`announce()`](../engines/announcer.md#api).

## Forms

- The `<input>` carries the `name`; no hidden input.
- Submits the text as typed; an empty field submits an empty string.
- `Enter` inside a form submits it natively, after `onvaluecommit`.
- `disabled` removes it from the submission; `readonly` does not.
- A form reset returns it to `defaultValue`, or to the text it mounted
  with.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: the [field attributes](../engines/field.md#attributes), and
`data-loading` while loading.

**Recipe** (`recipes.searchInput`): `base`; `sizes.sm` / `md` / `lg`; and
`parts.control`, `parts.leading`, `parts.input`, `parts.trailing`,
`parts.clear`, `parts.spinner`.

Shared recipes: `field`, `control`.

**Component tokens**: none.

## Configuration

- `defaults.SearchInput` — default props. A project whose search fields
  never show a label sets `defaults: { SearchInput: { labelPlacement:
  "hidden" } }`.
- Labels: `labels.searchInput.clear` ("Clear search").
- Icons: `search`, `close`, `spinner`.

## Usage sketches

```svelte
<!-- Filter a local list as the user types -->
<SearchInput
  label="Filter suppliers"
  labelPlacement="hidden"
  placeholder="Filter suppliers"
  bind:value={filter}
/>

<!-- Search a server on Enter -->
<SearchInput label="Search orders" bind:value={text} loading={searching} onvaluecommit={search} />
```

```svelte
<!-- A shortcut hint at the end -->
<SearchInput label="Search" labelPlacement="hidden" bind:value={text}>
  {#snippet trailing()}<Kbd>/</Kbd>{/snippet}
</SearchInput>
```

## Decisions

- **The text is `value`, not `query`.** `query` is the search text _of a
  chooser_ (`Select`, `Combobox`), which also has a `value` of its own.
  Here the text is the control's value.
- **Commit on `Enter` and on clear, not on blur.** This departs from the
  typed-input rule in
  [conventions §4](../../conventions.md#change-callbacks) on purpose: a
  commit is what starts a search, and leaving the field should not.
- **`Enter` always commits.** Running the same search again is a normal
  thing to do.
- **`loading` does not block the field.** The conventions define `loading`
  as "activation is ignored for now". A search field that stops accepting
  text while results load is unusable, so here, as on a chooser's
  `loading`, it describes the data and not the control.
- **`Escape` clears.** It is the convention for search fields, and the
  reason the clear button need not be a tab stop.
- **`clearable` defaults to `true`**, unlike `TextInput`.
- **No built-in debounce.** How long to wait, and whether to cancel a
  running request, belongs to whoever runs the search. See SI1.
- **The label follows the normal default.** It would be convenient to hide
  it by default, but a per-component exception to how label placement is
  resolved is exactly what v1 removes; a project sets it once in config.
- **No landmark.** One per field would litter a page that has several
  filter boxes.

Settled or corrected while building (2026-12-02):

- **An `Escape` that cleared is marked as used** (`preventDefault`), and
  one on an empty field is not touched. That is what a popup around the
  field will go by to close on the second press and not the first.
- **`Escape` clears whether or not there is a clear button.**
  `clearable={false}` removes the button, not the key.
- **The spinner waits `--ui-delay-spinner`** before it takes the icon's
  place, as a button's does, and the icon keeps its place under it, so
  nothing moves. `aria-busy` is set at once.
- **It renders `type="text"` with `role="searchbox"`**, not
  `type="search"`: no engine then draws a clear button or a decoration of
  its own. `inputmode="search"` and `enterkeyhint="search"` give the
  keyboard.
- **A press on the clear button does not take focus first**, as on
  `TextInput`; focus is then moved to the input.

## Acceptance checklist

- [x] Renders label, box, error and description per the field contract;
      the `id` lands on the `<input>`.
- [x] `bind:value` works both ways, including from `undefined`.
- [x] `onvaluechange` fires on every edit; `onvaluecommit` on `Enter`
      (changed or not) and on clear; nothing commits on blur.
- [x] Clear button and `Escape`: empty the text, keep focus, fire change
      and commit with `reason: "clear"`.
- [ ] `Escape` on an empty field is not handled; inside a `Popover` the
      first `Escape` clears and the second closes. (The first half is
      tested, and so is that a clearing `Escape` is marked as used.
      `Popover` comes with the layers engine in phase 3.)
- [x] `loading`: spinner replaces the icon after the delay with no layout
      shift, `aria-busy` is set, typing still works.
- [x] `role="searchbox"`; no browser-drawn clear button or decoration in
      any engine.
- [x] `icon` replaces the search icon; `leading` and `trailing` render.
- [x] Every label placement, including `hidden` and `floating`.
- [x] `disabled` and `readonly` behave per the conventions table.
- [x] Submits its text; form reset restores the reset target.
- [x] Same height as `TextInput` and `Button` at each size.
- [x] Server-renders with its value; hydrates without warnings.

## Open questions

| #   | Question                                                                                                               | Leaning                                                                                     |
| --- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| SI1 | Should it offer a commit after a pause in typing (a `commitDelay` in milliseconds), so live server search is one prop? | Not in 1.0. Add it if the tables and query packages end up writing the same debounce twice. |
