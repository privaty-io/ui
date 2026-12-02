# Truncate

Status: Approved · Tier 1.0 · Phase 3 · v0: done inline by the tables

## Purpose

Clips text that does not fit, to one line or a few, and gives the full
text back when it is needed: in a tooltip on hover and keyboard focus, and
by expanding in place on touch. The tooltip exists only while the text is
actually clipped.

Use something else when:

| Need                                      | Use                                               |
| ----------------------------------------- | ------------------------------------------------- |
| Clipping with no way to read the rest     | The `truncate` or `line-clamp` utility on `class` |
| A long text with a "Show more" control    | [`Collapsible`](./collapsible.md)                 |
| A hint that is not the element's own text | [`Tooltip`](./tooltip.md)                         |
| Text that must always be fully visible    | Let it wrap                                       |

## Anatomy

| Part | `data-ui`  | Element  | Notes                                                     |
| ---- | ---------- | -------- | --------------------------------------------------------- |
| Root | `truncate` | `<span>` | The target element. Holds the text and does the clipping. |

The tooltip is a [`Tooltip`](./tooltip.md) bubble and keeps its own
`tooltip` part.

## API

### Types

None.

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLSpanElement>`.

| Prop        | Type                      | Default       | Notes                                                                                        |
| ----------- | ------------------------- | ------------- | -------------------------------------------------------------------------------------------- |
| `children`  | `Snippet`                 | required      | The text. Inline markup is allowed (a [`Highlight`](./highlight.md), emphasis).              |
| `lines`     | `number`                  | `1`           | How many lines are shown before clipping.                                                    |
| `tooltip`   | `boolean`                 | `true`        | Offer the full text in a tooltip while clipped.                                              |
| `focusable` | `boolean`                 | `true`        | Be a tab stop while clipped, when nothing around it is focusable. See [Keyboard](#keyboard). |
| `placement` | `Placement`               | `"top-start"` | Of the tooltip.                                                                              |
| `class`     | `ClassValue`              | —             | Root. Width limits go here.                                                                  |
| `ref`       | `HTMLSpanElement \| null` | `null`        | Bindable.                                                                                    |

No `classes`: there are no parts besides the root.

### Snippets

Only `children`.

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Clipping.** One line ends in an ellipsis. Several lines end in an
  ellipsis on the last one. The root fills the width it is given and never
  makes its container wider.
- **Clipped or not** is measured, and kept up to date as the text, the
  container or the fonts change. While clipped the root has
  `data-clipped`. Text that fits has no tooltip, is not focusable and
  behaves as plain text.
- **Tooltip.** While clipped, hovering the text or focusing it shows the
  full text in a tooltip, with the tooltip's usual delays. The tooltip
  shows the root's text content as plain text and wraps at the tooltip's
  maximum width.
- **Inside something focusable.** When the root is inside a link, a
  button, an option or another focusable element, that element is the
  tooltip's trigger: hovering or focusing it shows the full text, and the
  root itself is never a tab stop.
- **Touch.** Tooltips do not appear on touch. On a coarse pointer, a tap
  on clipped text expands it in place (all lines shown, `data-expanded`),
  and a second tap clips it again. Inside something pressable the tap
  belongs to that element and nothing expands: the full text is expected
  where the press leads.
- **Selection and copy** work on the full text, not on what is visible.
- **Server rendering.** The text is rendered clipped by CSS. Whether it is
  clipped is only known after hydration, so `data-clipped`, the tab stop
  and the tooltip appear then; nothing in the layout changes.

## Keyboard

| Key                | Action                                                                                |
| ------------------ | ------------------------------------------------------------------------------------- |
| `Tab`, `Shift+Tab` | While clipped and `focusable`, the text is a tab stop; focusing it shows the tooltip. |
| `Escape`           | Hides the tooltip.                                                                    |

- The text is a tab stop only while it is clipped, only with `focusable`,
  and only when it has no focusable ancestor to borrow.
- In repeated content (the cells of a table, the rows of a long list) set
  `focusable={false}` and make the row, the cell or a link the focusable
  thing instead: hundreds of tab stops help nobody.

## Accessibility

- The full text is always in the DOM. Clipping is visual only, so a
  screen reader reads all of it and the tooltip adds nothing for it: the
  tooltip's `relation` is `"none"`.
- A focusable clipped text has no role; it is text that can receive focus
  so that sighted keyboard users can read the rest.
- The native `title` attribute is never used.
- With `tooltip={false}` or `focusable={false}`, make sure the full text is
  reachable some other way (the destination of the link around it, a
  detail view).

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="truncate"`, `data-clipped` (the text
does not fit), `data-expanded` (expanded by a tap), `data-lines` (when
more than one).

**Recipe** (`recipes.truncate`): `base` only: the ellipsis and the display
of the root. The line limit itself is mechanics set by the component. The
tooltip is styled by `recipes.tooltip`.

**Component tokens**: none.

## Configuration

- `defaults.Truncate` — default props.
- Labels: none. Icons: none.

## Usage sketches

```svelte
<Truncate class="max-w-64">{supplier.name}</Truncate>

<Truncate lines={2}>{product.description}</Truncate>

<!-- Inside a link: the link is the trigger and the tab stop -->
<Link href={orderUrl}><Truncate>{order.title}</Truncate></Link>

<!-- A table cell: no tab stop per cell -->
<Truncate focusable={false}>{row.reference}</Truncate>
```

## Decisions

- **A tooltip only when clipped.** A tooltip repeating fully visible text
  is noise. v0's tables solved this inline, per column; it is one
  component now.
- **`lines` is a prop although `line-clamp` is one utility.** The
  conventions rule out props for what a single class does. Here the
  component has to know the limit itself: it measures whether the text is
  actually clipped to decide on the tooltip, the tab stop and
  `data-clipped`, and a limit set only in CSS would have to be read back
  and kept in step.
- **Clipped state is measured continuously**, not only on hover, because
  the tab stop has to exist before the user gets there. One shared
  observer serves every instance.
- **Focusable by default when standing alone.** Without it, a keyboard
  user who is not using a screen reader cannot read the rest. `focusable`
  exists because in tables that default is wrong.
- **Borrows a focusable ancestor.** A truncated link label must not add a
  second tab stop inside the link.
- **Tap to expand on touch.** It is the only device where the tooltip
  cannot serve, and the full text must not depend on hover
  ([conventions §11](../../conventions.md#11-responsive-and-touch)).
- **The expanded state is not a prop.** It is a momentary reading aid, not
  application state. A text that the application opens and closes is a
  `Collapsible`.
- **`tooltip` and `focusable` are booleans** named after what they turn
  on; both default to on.
- **`placement` defaults to `top-start`**, so the full text starts where
  the clipped text starts.

## Acceptance checklist

- [ ] One line and several lines clip with an ellipsis; the root never
      widens its container.
- [ ] `data-clipped` appears and disappears as the text, the width and the
      fonts change.
- [ ] Text that fits: no tooltip, no tab stop.
- [ ] Clipped: tooltip on hover and on keyboard focus, with the full text;
      `Escape` hides it.
- [ ] Inside a link or button: that element triggers the tooltip and the
      root is not a tab stop.
- [ ] `focusable={false}` and `tooltip={false}` each do what they say.
- [ ] Coarse pointer: a tap expands and a second tap clips; inside a
      pressable element nothing expands.
- [ ] A screen reader reads the full text once, with no extra description.
- [ ] Copying a selection gives the full text.
- [ ] Server-renders clipped; hydration adds the hooks without moving
      anything.
- [ ] 500 instances on a page do not slow resizing.

## Open questions

| #    | Question                                                                             | Leaning                                                                                   |
| ---- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| TRN1 | Should `focusable` default to `true` (proposed) or `false`?                          | `true`. The accessible default is the right one; tables opt out where rows are focusable. |
| TRN2 | Is truncation in the middle needed (file names, long ids: `invoice-2026…final.pdf`)? | Not in 1.0. Add a `position` prop if a screen needs it.                                   |
