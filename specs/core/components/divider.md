# Divider

Status: Built (2026-12-02) · Tier 1.0 · Phase 1 · v0: `Divider`, reworked

## Purpose

A hairline that separates two pieces of content: sections of a form, groups
in a toolbar, items in a header row. It can carry a short piece of text
("or", "Optional details").

Use something else when:

| Need                                | Use                                                  |
| ----------------------------------- | ---------------------------------------------------- |
| Separating whole surfaces           | Two [`Tile`](./tile.md)s; the gutter separates them. |
| A boundary the user can drag        | `SplitPane` (later).                                 |
| A line between groups of menu items | The menu's own separator ([`Menu`](./menu.md)).      |
| Space, with no line                 | A margin or gap utility.                             |

## Anatomy

| Part  | `data-ui`       | Element  | Notes                                                           |
| ----- | --------------- | -------- | --------------------------------------------------------------- |
| Root  | `divider`       | `<div>`  | The target element. Without text, the root is the line itself.  |
| Line  | `divider.line`  | `<span>` | With text only: one before and one after the label. Decorative. |
| Label | `divider.label` | `<span>` | With text only: the `children`.                                 |

## API

### Types

None. `Orientation` is the shared type.

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLDivElement>`.

| Prop          | Type                     | Default        | Notes                                          |
| ------------- | ------------------------ | -------------- | ---------------------------------------------- |
| `orientation` | `Orientation`            | `"horizontal"` | The direction of the line.                     |
| `children`    | `Snippet`                | —              | Short text set into the line. Horizontal only. |
| `class`       | `ClassValue`             | —              | Root.                                          |
| `classes`     | parts: `line`, `label`   | —              |                                                |
| `ref`         | `HTMLDivElement \| null` | `null`         | Bindable.                                      |

### Snippets

Only `children`.

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Horizontal.** Spans the full width of its container, `--ui-line-width`
  thick.
- **Vertical.** Stretches to the height of the row it is in, so it needs a
  flex or grid parent. It has no height of its own.
- **With text.** The text sits in the middle of the line, small and muted,
  on one line, with a line segment on each side. Each segment keeps a
  minimum length, so the label never touches the container's edges.
- **Vertical with text** is not supported: the text is not rendered and a
  development warning is logged.
- **Spacing.** A divider has no margin. The space around it comes from the
  parent's gap or a margin utility on `class`.
- **Color.** `--ui-line-strong`: one step past the hover wash, so the line
  stays visible on a hovered row.
- Not interactive in any way.

## Keyboard

None.

## Accessibility

- The root has `role="separator"`, with `aria-orientation="vertical"` when
  vertical (horizontal is the role's default).
- With text, the separator is named by its label through
  `aria-labelledby`, because a separator's own content is not exposed. The
  two line segments are hidden from assistive technology.
- For a line that is purely visual and separates nothing a listener needs
  to know about, pass `aria-hidden="true"`.
- The line stays visible in forced-colors mode.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="divider"`, `data-orientation`,
`data-labelled` (when it has text).

**Recipe** (`recipes.divider`):

| Key                                                 | Styles                                          |
| --------------------------------------------------- | ----------------------------------------------- |
| `base`                                              | What both orientations share                    |
| `orientations.horizontal` / `orientations.vertical` | Width, height, stretch                          |
| `parts.line`, `parts.label`                         | The segments and the text of a labelled divider |

**Component tokens**: `--ui-divider-color` (defaults to
`--ui-line-strong`).

Global tokens used: `--ui-line-width`, `--ui-subtle` (label text),
`--ui-font-size-xs`.

## Configuration

- `defaults.Divider` — default props.
- Labels: none. Icons: none.

## Usage sketches

```svelte
<Divider />

<Divider>Optional details</Divider>

<div class="flex items-center gap-2">
  <Button variant="ghost">Bold</Button>
  <Divider orientation="vertical" />
  <Button variant="ghost">Link</Button>
</div>
```

## Decisions

- **`orientation`, not `vertical`** (D9). One name for direction across
  the library.
- **The text is `children`, not `label`.** In v0 it was `label`, which
  everywhere else means a control's accessible name. Here it is visible
  content.
- **Named through `aria-labelledby` when it has text.** v0 put the text
  inside a `role="separator"` element, where assistive technology does not
  read it.
- **Always `role="separator"`**, with `aria-hidden` as the way out.
  A `decorative` prop would add vocabulary for what one ARIA attribute
  already says.
- **One element type.** A `<div>` in every form, so `ref` and rest props
  have one type. `<hr>` cannot hold a label.
- **Rest props are forwarded.** v0's `Divider` dropped them.
- **No margin and no `spacing` prop.** One utility does it.
- **Uses the strong line.** Carried over from v0's rule that inner lines
  sit one step past the hover wash.

Corrections made while building (D30):

- **`data-labelled`** marks a divider with text, which the recipe lays out
  as two segments around a label. The attribute list did not have it.

## Acceptance checklist

- [x] Horizontal: a full-width hairline with `role="separator"`.
- [x] Vertical: stretches in a flex row; has `aria-orientation="vertical"`.
- [x] With text: centered label, a segment on each side, and the
      separator's accessible name is the text.
- [x] Vertical with text warns in development and renders the line only.
- [x] `aria-hidden="true"` removes it from the accessibility tree.
- [x] No margin of its own.
- [x] Visible on a hovered row, in light and dark, and in forced-colors
      mode. (Forced colors: the line is a border, which the mode keeps. Read
      from computed styles with the mode emulated in Chromium.)
- [x] Rest props and attachments reach the root; `ref` is the root.

## Open questions

| #   | Question                                                                 | Leaning                                                                 |
| --- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| DV1 | Should the label be alignable to the start or end instead of the center? | Not in 1.0. Hiding one segment through `classes.line` covers a one-off. |
