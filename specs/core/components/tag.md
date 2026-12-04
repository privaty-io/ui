# Tag

Status: Built (2026-12-02) · Tier 1.0 · Phase 1 · v0: new

## Purpose

A small token that stands for one piece of the user's data: a selected
option in a [`MultiSelect`](./multi-select.md), an entry in a `TagsInput`,
an applied filter, a recipient, a keyword. It can be removed.

**Tag or Badge.** A tag is something the _user_ chose or typed, and they
can take it away again. A [`Badge`](./badge.md) is something the
_application_ says about a thing, with a tone that carries meaning, and it
cannot be operated.

Use something else when:

| Need                                    | Use                                        |
| --------------------------------------- | ------------------------------------------ |
| A status label                          | `Badge`.                                   |
| Choosing several values from a list     | `MultiSelect`; it renders the tags itself. |
| Typing a free list of values            | `TagsInput`; it renders the tags itself.   |
| A chip that toggles a filter on and off | `ToggleButton`.                            |

## Anatomy

| Part   | `data-ui`    | Element                                                     | Notes                              |
| ------ | ------------ | ----------------------------------------------------------- | ---------------------------------- |
| Root   | `tag`        | `<span>`                                                    | The target element of a plain tag. |
| Icon   | `tag.icon`   | wrapper                                                     | Optional. Decorative.              |
| Label  | `tag.label`  | `<span>`; a `<button>` with `onclick`, an `<a>` with `href` | The `children`.                    |
| Remove | `tag.remove` | `<button>`                                                  | Only when `onremove` is given.     |

## API

### Types

None.

### Props

Rest props go to the target element. That is the root for a plain tag, and
the label when the label is a button or a link (`onclick` or `href`), so
that a trigger's props can be spread on a pressable tag and land on the
element that is pressed. The props type extends
`HTMLAttributes<HTMLElement>`.

| Prop       | Type                             | Default      | Notes                                                               |
| ---------- | -------------------------------- | ------------ | ------------------------------------------------------------------- |
| `children` | `Snippet`                        | required     | The text.                                                           |
| `icon`     | `IconSource`                     | —            | Leading icon.                                                       |
| `href`     | `string`                         | —            | Makes the label a link, for a tag that leads to what it stands for. |
| `size`     | `Size`                           | from density | A tag of a given size fits inside a box control of the same size.   |
| `disabled` | `boolean`                        | `false`      | Dimmed; the remove button and a pressable label are disabled.       |
| `class`    | `ClassValue`                     | —            | Root.                                                               |
| `classes`  | parts: `icon`, `label`, `remove` | —            |                                                                     |
| `ref`      | `HTMLElement \| null`            | `null`       | Bindable. The target element.                                       |

### Snippets

Only `children`.

### Callbacks

| Callback   | Arguments | Notes                                                                             |
| ---------- | --------- | --------------------------------------------------------------------------------- |
| `onremove` | `()`      | Passing it makes the tag removable: the remove button is rendered and calls this. |

The tag does not remove itself. The consumer removes the value from its
data and the tag goes with it.

Passing `onclick` makes the label a button, which then is the target
element, so a tag can be pressed to edit what it stands for (a filter chip
opening its editor).

### Exported methods

None.

## Behavior

- **Inline.** Tags flow and wrap as inline blocks; a row of tags wraps
  onto further lines.
- **Long text.** The label stays on one line and is cut off with an
  ellipsis once the tag reaches `--ui-tag-max-width` or the width of its
  container.
- **Removing.** The remove button calls `onremove`.
- **Pressing.** With `onclick` or `href` the label is a button or a link
  and is the tag's first tab stop; the remove button, when present, is a
  separate control beside it, never inside it. Without either, the label
  is plain text and nothing but the remove button is pressable.
- **Disabled.** The tag is dimmed, and neither its remove button nor a
  pressable label can be focused or pressed.
- **Focus after removal.** When a tag is removed while its remove button
  has focus, the tag does not decide where focus goes. Inside
  `MultiSelect` and `TagsInput` the control keeps focus on its input. In
  a hand-built list, the consumer moves focus (to the next tag's remove
  button, or to the control that adds tags).
- **Inside a control.** `MultiSelect` and `TagsInput` own the keyboard for
  their tags: in both, `Backspace` removes the last one; in `TagsInput`
  the arrow keys also move between tags, while in `MultiSelect` any other
  tag is removed by deselecting its option in the list. In both the remove
  button is not a tab stop, per the
  [field engine's rule for built-in buttons](../engines/field.md#box-controls).
- **Touch.** The remove button's hit area is at least 24 by 24 px always
  and 44 by 44 px on coarse pointers. It may extend past the visible
  button, up to the edges of the tag.

## Keyboard

For a standalone, removable tag:

| Where         | Key                   | Action           |
| ------------- | --------------------- | ---------------- |
| Remove button | `Enter`, `Space`      | Removes the tag. |
| Remove button | `Backspace`, `Delete` | Removes the tag. |
| Remove button | `Tab`, `Shift+Tab`    | Moves focus on.  |

A pressable label takes `Enter` and `Space` as any button or link does. A
tag with neither `onremove`, `onclick` nor `href` has no keys and is not
focusable.

## Accessibility

- The root is a `<span>` with no role. A set of tags should be marked up
  as a list by whatever renders them; `MultiSelect` and `TagsInput` do.
- The remove button is named from two elements: its own text from config
  ("Remove") followed by the tag's label, through `aria-labelledby`. A tag
  "Denmark" gives a button named "Remove Denmark", with no string
  concatenation and whatever the label snippet contains.
- The icon and the remove glyph are hidden from assistive technology.
- A disabled tag's remove button has native `disabled`.
- Text meets 4.5:1 against the tag's background; the tag's boundary meets
  3:1 against the surface it sits on, or has a border that does.
- The focus ring shows on the remove button on keyboard focus.
- Visible border in forced-colors mode.

## Forms

None. A tag submits nothing. The control that renders tags submits the
values.

## Styling hooks

**Attributes on the root**: `data-ui="tag"`, `data-size` (when `size` is
set), `data-disabled`, `data-removable` (when `onremove` is given).

**Recipe** (`recipes.tag`):

| Key                                         | Styles                                              |
| ------------------------------------------- | --------------------------------------------------- |
| `base`                                      | Layout, background, border, pill radius, truncation |
| `sizes.sm` / `md` / `lg`                    | Height, padding, text size, icon size               |
| `parts.icon`, `parts.label`, `parts.remove` | The parts                                           |

The remove button draws on the shared `pressable` recipe.

**Component tokens**:

| Token                 | Default                | Notes                                    |
| --------------------- | ---------------------- | ---------------------------------------- |
| `--ui-tag-background` | `--ui-neutral-soft`    | Set it per tag to color-code categories. |
| `--ui-tag-text`       | `--ui-on-neutral-soft` |                                          |
| `--ui-tag-radius`     | `--ui-radius-pill`     |                                          |
| `--ui-tag-max-width`  | `100%`                 |                                          |

A tag's height is derived from the current control height, so it sits
inside a box control of the same size with even space above and below.

## Configuration

- `defaults.Tag` — default props.
- Labels: `labels.tag.remove` ("Remove").
- Icons: `close`.

## Usage sketches

```svelte
<Tag>Denmark</Tag>

<ul class="flex flex-wrap gap-1">
  {#each filters as filter (filter.id)}
    <li>
      <Tag icon={FilterIcon} onremove={() => removeFilter(filter.id)}>
        {filter.label}
      </Tag>
    </li>
  {/each}
</ul>

<!-- Color-coded by the project's own data -->
<Tag style="--ui-tag-background: {label.color}">{label.name}</Tag>
```

## Decisions

- **Separate from `Badge`.** v0 had one "chip" doing both jobs. Splitting
  by who owns the content (the application or the user) gives each a
  clear API: tones on one, removal on the other.
- **`onremove` makes it removable.** A separate `removable` boolean would
  allow a remove button that does nothing. The callback is the feature.
- **A tag can be pressed, through its label.** The query UI package's filter
  chips need a tag that opens an editor and can also be removed. Making the
  whole tag a button would put the remove button inside another button, so
  the label becomes the button (or link) and the two sit side by side.
  This settles what was open question TG1.
- **`onremove` takes no arguments.** The consumer wrote the tag and knows
  which one it is.
- **The tag does not remove itself.** It has no state; the consumer's
  data is the source of truth.
- **No `tone` or `variant`.** A tag's color, when it has one, is the
  user's data (a label color), not a status. It is set with component
  tokens.
- **Pill shape.** It is what tells a tag from a badge at a glance.
- **`size` follows density**, unlike `Badge`, because tags live inside
  controls and must fit them.
- **Named through `aria-labelledby`.** The label is a snippet, so the
  name cannot be assembled as a string.

Corrections made while building (D30):

- **The text is never under the smallest text size.** A tag's text is a step
  below its control's, and at `sm` in the compact density that step fell
  below `--ui-font-size-xs`.

Corrections made while building phase 4 (D30):

- **A control tells the tags it renders that they are its own.**
  `MultiSelect` and `TagsInput` own the keyboard for their tags, so the
  remove button of a tag inside one is no tab stop. It is said through
  context, and `Tag` has no prop for it: a hand-built list of tags keeps
  its buttons in the tab order, which is where a keyboard reaches them.

- **A control can make its tags lower.** Under a floating label
  `MultiSelect` and `TagsInput` do, by `0.25rem`, from their own recipes:
  the label's line needs the room.

## Acceptance checklist

- [x] Renders a `<span>` with the label; no button without `onremove`.
- [x] With `onremove`: a remove button named "Remove" plus the label;
      click, `Enter`, `Space`, `Backspace` and `Delete` call `onremove`.
- [x] `disabled`: dimmed; the remove button is not focusable and does not
      call `onremove`.
- [x] A `sm`, `md` and `lg` tag fits inside a `MultiSelect` of the same size
      without changing its height; without `size` it follows density.
- [x] Long text truncates with an ellipsis at the maximum width.
- [x] Tags wrap as a row.
- [ ] Remove button hit area meets the minimums on fine and coarse pointers.
      (The 24 px minimum is measured. The 44 px one is in the recipe behind
      `pointer-coarse:`; the test browsers have no coarse pointer to measure
      it with.)
- [x] `--ui-tag-background` recolors one tag.
- [x] Light and dark; visible border in forced-colors mode. (Read from
      computed styles with forced colors emulated in Chromium; not yet seen
      in the contrast themes of Windows.)
- [x] Rest props and attachments reach the root; `ref` is the root.

## Open questions

| #   | Question                                                         | Leaning                                                                                                    |
| --- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| TG2 | Should the full text of a truncated tag be offered in a tooltip? | Yes, through `Truncate`, from phase 3 when it is built. Until then the label is clipped without a tooltip. |
