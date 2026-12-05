# Truncate

Status: Built (2026-12-03) · Tier 1.0 · Phase 3 · v0: done inline by the tables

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
  makes its container wider. In a grid, or in a row of a flex box, the
  cell that holds it needs `min-w-0`, as anything that is to shrink does.
- **Clipped or not** is measured, and kept up to date as the text, the
  container or the fonts change. While clipped the root has
  `data-clipped`. Text that fits has no tooltip, is not focusable and
  behaves as plain text.
- **Tooltip.** While clipped, hovering the text or focusing it shows the
  full text in a tooltip, with the tooltip's usual delays. The tooltip
  shows the root's text content as plain text and wraps at the tooltip's
  maximum width.
- **Inside something pressable.** When the root is inside a link, a
  button, an option, a menu item, a tab or another element that is
  pressed, that element is the tooltip's trigger: hovering or focusing it
  shows the full text, the tooltip stands at the text, and the root itself
  is never a tab stop. An element that only holds focus (a scroll area, a
  dialog, a table row) is not borrowed.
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
  and only when it has no pressable ancestor to borrow.
- In repeated content (the cells of a table, the rows of a long list) set
  `focusable={false}` and make the row, the cell or a link the focusable
  thing instead: hundreds of tab stops help nobody.

## Accessibility

- The full text is always in the DOM. Clipping is visual only, so a
  screen reader reads all of it and the tooltip adds nothing for it: the
  tooltip's `relation` is `"none"`, and its bubble is `aria-hidden`.
- The text listens for a click only where a tap opens it, on a coarse
  pointer and outside anything pressable. Text that listens for one is
  "clickable" to NVDA.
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
- **Borrows what is pressed, not what merely holds focus.** The spec said any
  focusable ancestor. A scroll area, a dialog and a focusable table row are
  focusable too, and each would show the tooltips of every text inside it at
  once. (Correction made while building, D30.)
- **The tooltip stands at the text, also when a link or a button shows it**,
  so the full text starts where the clipped text starts.
- **Measured by the scroll size, and by the text itself when that is one pixel
  off.** A scroll width is a whole number and a text's width is not, so a
  single pixel can be rounding alone.
- **One observer of sizes and one of text for the page, and the fonts' own
  event.** A font that arrives changes what fits and changes no box. The
  library holds the font set for as long as the page lives: WebKit collects a
  font set that nothing refers to, and a listener on it is gone with it.
  (Found by a test that failed now and then, in WebKit alone.)
- **A button's label can be narrower than its text**, which is what lets a
  `Truncate` inside a `Button` clip. Before, the label pushed out of a button
  that had a width. (D30, a correction to the button recipe.)
- **Opened by a tap, it stays marked as clipped.** It still does not fit;
  `data-expanded` says it is shown whole for now.
- **The bubble is hidden from assistive technology.** Corrected on
  2026-12-05. The bubble is written after the text, which inside a link or a
  button is inside that element, and an element named by its content was
  named by the text twice while the bubble showed: VoiceOver and NVDA both
  read "Nordic Paper … Copenhagen Nordic Paper … Copenhagen button" on
  focus. A relation of `"none"` wires nothing and hides nothing.
- **No click is listened for where a click does nothing.** The tap that
  opens the text is listened for while the pointer is coarse
  (`whileCoarse` of the presentation engine), and the tooltip of a text
  that stands alone listens for none: NVDA said "clickable" before every
  truncated label. (Found by the screen reader check, 2026-12-05.)

## Acceptance checklist

- [x] One line and several lines clip with an ellipsis; the root never
      widens its container.
- [x] `data-clipped` appears and disappears as the text, the width and the
      fonts change.
- [x] Text that fits: no tooltip, no tab stop.
- [x] Clipped: tooltip on hover and on keyboard focus, with the full text;
      `Escape` hides it.
- [x] Inside a link or button: that element triggers the tooltip and the
      root is not a tab stop.
- [x] `focusable={false}` and `tooltip={false}` each do what they say.
- [x] Coarse pointer: a tap expands and a second tap clips; inside a
      pressable element nothing expands.
      With the pointer query answered for the test. A real touch screen is not
      verified here.
- [x] A screen reader reads the full text once, with no extra description.
      The text is in the page whole and the tooltip is wired to nothing, which
      is tested. Heard on GitHub's runners on 2026-12-05, under VoiceOver with
      WebKit and NVDA with Chromium and with Firefox: "Nordic Paper and
      Packaging Supplies of Greater Copenhagen, button", once, for a label
      that is cut short.
- [x] Copying a selection gives the full text.
- [x] Server-renders clipped; hydration adds the hooks without moving
      anything.
- [x] 500 instances on a page do not slow resizing.

## Open questions

| #    | Question                                                                             | Leaning                                                                                   |
| ---- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| TRN1 | Should `focusable` default to `true` (proposed) or `false`?                          | `true`. The accessible default is the right one; tables opt out where rows are focusable. |
| TRN2 | Is truncation in the middle needed (file names, long ids: `invoice-2026…final.pdf`)? | Not in 1.0. Add a `position` prop if a screen needs it.                                   |
