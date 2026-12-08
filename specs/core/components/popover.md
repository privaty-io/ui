# Popover

Status: Built (2026-12-03) · Tier 1.0 ·
Phase 3 · v0: `Popover`, reworked

## Purpose

An interactive panel that opens next to the element that triggered it:
filters, a small form, extra details with actions. It does not block the
rest of the page.

`Popover` is also the reference for every other anchored popup. `Select`,
`Menu`, `Combobox` and the pickers are separate components, but they open,
position, dismiss and adapt to small screens exactly as described here,
through the same engines.

Use something else when:

| Need                                              | Use                            |
| ------------------------------------------------- | ------------------------------ |
| A short, non-interactive hint                     | `Tooltip`                      |
| A list of actions                                 | `Menu`                         |
| Choosing a value                                  | `Select`, `Combobox`, a picker |
| Content the user must deal with before continuing | `Dialog`                       |
| A large secondary panel                           | `Drawer`                       |

## Anatomy

| Part    | `data-ui`       | Element        | Notes                                                    |
| ------- | --------------- | -------------- | -------------------------------------------------------- |
| Trigger | —               | the consumer's | Rendered by the `trigger` snippet. Not wrapped.          |
| Panel   | `popover`       | `<div>`        | The root and target element. Lives in the top layer.     |
| Title   | `popover.title` | heading        | Only when `title` is given, in the popover presentation. |
| Body    | `popover.body`  | `<div>`        | Holds `children`.                                        |

In the sheet presentation the panel is rendered inside a
[`Sheet`](./sheet.md). The backdrop, handle, heading, close button and
scrolling body around it are the sheet's parts and carry the sheet's names
(`sheet.backdrop`, `sheet.handle`, `sheet.title`, `sheet.close`,
`sheet.body`); the popover has no parts of its own for them
([presentation](../engines/presentation.md#what-changes-in-the-sheet-presentation)).
The `title` is then rendered as `sheet.title`.

There is no arrow in 1.0.

## API

### Types

```ts
/** A point or rectangle in viewport coordinates, for popovers that are not
 *  attached to an element (a position in a canvas, a text selection). */
interface AnchorRect {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

type PopoverCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "swipe";
```

### Props

Rest props go to the panel. The props type extends
`HTMLAttributes<HTMLDivElement>`, minus `title` (redefined: ours is the
visible heading, not the HTML tooltip attribute).

| Prop                  | Type                                              | Default    | Notes                                                                                      |
| --------------------- | ------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------ |
| `open`                | `boolean`                                         | `false`    | Bindable.                                                                                  |
| `anchor`              | `HTMLElement \| AnchorRect \| null`               | —          | What to attach to when there is no `trigger`. With a `trigger`, the trigger is the anchor. |
| `title`               | `string \| Snippet`                               | —          | Visible heading; names the popover. Without it, pass `aria-label` or `aria-labelledby`.    |
| `placement`           | `Placement`                                       | `"bottom"` | Overlay contract.                                                                          |
| `offset`              | `number`                                          | from theme | Overlay contract.                                                                          |
| `flip`                | `boolean`                                         | `true`     | Overlay contract.                                                                          |
| `shift`               | `boolean`                                         | `true`     | Overlay contract.                                                                          |
| `viewportPadding`     | `number`                                          | `8`        | Overlay contract.                                                                          |
| `matchAnchorWidth`    | `boolean`                                         | `false`    | Overlay contract.                                                                          |
| `presentation`        | `Presentation`                                    | `"auto"`   | Overlay contract.                                                                          |
| `closeOnEscape`       | `boolean`                                         | `true`     | Overlay contract.                                                                          |
| `closeOnOutsidePress` | `boolean`                                         | `true`     | Overlay contract.                                                                          |
| `closeOnFocusOut`     | `boolean`                                         | `true`     | Closes when keyboard focus leaves both the panel and the trigger.                          |
| `initialFocus`        | `"auto" \| "none" \| (() => HTMLElement \| null)` | `"auto"`   | `auto`: the element marked `autofocus`, else the first focusable element, else the panel.  |
| `returnFocus`         | `boolean`                                         | `true`     | On close, focus goes back to the trigger, unless the user moved focus elsewhere.           |
| `keepMounted`         | `boolean`                                         | `false`    | Overlay contract.                                                                          |
| `class`               | `ClassValue`                                      | —          | Panel.                                                                                     |
| `classes`             | parts: `title`, `body`                            | —          | The sheet's chrome is styled through the shared `sheet` recipe.                            |
| `ref`                 | `HTMLDivElement \| null`                          | `null`     | Bindable. The panel.                                                                       |

### Snippets

| Snippet    | Argument          | Notes                                                                                                                  |
| ---------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `trigger`  | `{ props, open }` | Optional. The [trigger contract](../../conventions.md#the-trigger-snippet). Omit it and use `anchor` with `bind:open`. |
| `children` | `{ close }`       | Required. `close()` closes the popover, for a Done or Cancel button inside.                                            |

### Callbacks

| Callback       | Arguments                                | Notes                     |
| -------------- | ---------------------------------------- | ------------------------- |
| `onopenchange` | `(open, { reason: PopoverCloseReason })` | User-caused changes only. |

### Exported methods

None. Open and close through `open`.

## Behavior

### Opening and closing

- Activating the trigger toggles the popover.
- It closes on Escape, on a press outside the panel and trigger, when
  keyboard focus leaves it, and through `close()` or `open`. Each can be
  switched off with its `closeOn…` prop.
- Content is mounted when it opens and unmounted after its exit transition,
  unless `keepMounted`.
- If the trigger or anchor element is removed while open, the popover
  closes.
- To refuse a close (unsaved input), use a function binding on `open`.

### Layering

- The panel is in the top layer; it is never clipped by an overflowing or
  transformed ancestor and needs no z-index.
- A popover opened from inside another is its child: Escape closes the
  inner one first, and a press inside the inner one is not "outside" for
  the outer one.
- Opening a popover that is not nested in the current one closes the
  current one. Only one chain of popovers is open at a time.
- A popover inside a `Dialog` works without extra setup.

### Position (popover presentation)

- Positioned against the trigger or `anchor` using the overlay contract's
  props.
- Follows the anchor while the page or any ancestor scrolls, and when
  either the anchor or the panel changes size.
- Hidden while the anchor is scrolled out of view; shown again when it
  returns. It stays open throughout. It is not hidden while it contains
  keyboard focus: a panel the user is typing in stays visible at the
  nearest edge, so focus is never on something invisible and hiding never
  blurs it into a `focus-out` close.
- Never taller or wider than the viewport minus `viewportPadding`; the body
  scrolls if the content is larger.
- Does not lock page scroll, and the rest of the page stays interactive.

### Sheet presentation

With `presentation="sheet"`, or `"auto"` on a compact viewport, the popover
opens as a modal bottom sheet:

- Full width, attached to the bottom edge, at most about 85% of the
  viewport height; the body scrolls.
- A backdrop covers the page. The page behind is inert and does not scroll.
- A drag handle at the top; dragging or flicking the sheet down closes it
  (`reason: "swipe"`). A close button gives the same result without a
  gesture. Both, like the backdrop, belong to the
  [`Sheet`](./sheet.md) the panel is rendered in.
- The `title` is shown as the sheet's heading.
- It stays clear of the on-screen keyboard and of device safe areas.
- Focus is trapped inside while it is open.
- The presentation is chosen when the popover opens and kept until it
  closes, even if the viewport changes size in between.

### Motion

Fades and slides a few pixels from the side it is attached to (the sheet
slides up from the bottom edge). Durations and easing come from motion
tokens. With reduced motion requested there is no movement.

## Keyboard

| Where           | Key                | Action                                                                                             |
| --------------- | ------------------ | -------------------------------------------------------------------------------------------------- |
| Trigger         | `Enter`, `Space`   | Toggles the popover.                                                                               |
| Panel           | `Escape`           | Closes this popover and returns focus to its trigger.                                              |
| Panel (popover) | `Tab`, `Shift+Tab` | Moves through the panel's content in order. Moving past either end leaves the panel and closes it. |
| Panel (sheet)   | `Tab`, `Shift+Tab` | Cycles within the sheet.                                                                           |

## Accessibility

- Follows the ARIA dialog pattern in its non-modal form.
- The panel has `role="dialog"` and a name: the `title`, or `aria-label` /
  `aria-labelledby`. Development warning when it has none.
- The trigger receives `aria-haspopup="dialog"`, `aria-expanded`, and
  `aria-controls` while open, through the trigger props.
- In the sheet presentation the sheet is the dialog: it carries the
  dialog role, `aria-modal="true"` and the name, and the panel inside it is
  a plain container, so there is one dialog, not two.
- The sheet's close button is named by the shared `labels.sheet.close`.
- Focus moves into the panel on open and back to the trigger on close, as
  described under Props.

## Forms

None. Controls placed inside a popover take part in whatever form they
belong to; the popover does not affect that.

## Styling hooks

**Attributes on the panel**: `data-ui="popover"`, `data-state`,
`data-placement` (the side actually used, after flipping),
`data-presentation`.

**Recipe** (`recipes.popover`):

| Key                                             | Styles                                                  |
| ----------------------------------------------- | ------------------------------------------------------- |
| `base`                                          | Additions to the raised surface: padding, maximum width |
| `presentations.popover` / `presentations.sheet` | What differs between the two                            |
| `parts.title`, `parts.body`                     | The parts                                               |

Shared recipes: [`popup`](../foundations/recipes.md#shared-recipes) for the
raised surface in the popover presentation; `sheet` and `backdrop` for the
sheet presentation, which is the `Sheet` component's surface, so every
bottom sheet in a project looks the same.

**Component tokens**: `--ui-popover-radius`, `--ui-popover-padding`,
`--ui-popover-max-width`, `--ui-popover-offset` (defaults to the global
`--ui-popup-offset`).

## Configuration

- `defaults.Popover` — default props.
- Labels: none of its own. The sheet presentation's close button uses the
  shared `labels.sheet.close` ("Close").
- Icons: `close` (the sheet's close button).
- The compact breakpoint that `presentation="auto"` uses is the global
  one from the [theme stylesheet](../foundations/tokens.md#breakpoint),
  not a popover setting.

## Usage sketches

```svelte
<Popover title="Filters">
  {#snippet trigger({ props })}
    <Button {...props} icon={FilterIcon}>Filters</Button>
  {/snippet}

  {#snippet children({ close })}
    <FilterForm />
    <Button variant="primary" onclick={close}>Done</Button>
  {/snippet}
</Popover>
```

```svelte
<!-- No trigger: opened from code, attached to a point -->
<Popover bind:open anchor={clickPoint} aria-label="Cell details">
  <CellDetails {cell} />
</Popover>
```

## Decisions

- **Non-modal by default, modal as a sheet.** A popover next to its trigger
  should not freeze the page. A bottom sheet covers the page anyway, so it
  takes the modal behavior a user expects there.
- **Closes when focus leaves.** The native popover behavior leaves a panel
  open after a keyboard user has tabbed away from it. `closeOnFocusOut`
  defaults to on so that cannot happen.
- **One trigger contract.** v0 gave `Popover`, `Tooltip` and `Modal`
  triggers three different prop bags and located the anchor through a
  wrapper element. The bag is now opaque and registers the anchor itself.
- **`anchor` exists** for popovers that are not opened by a button next to
  them. v0 had no way to do this.
- **No `modal` prop.** A modal anchored panel is a `Dialog`.
- **The body leaves a focus ring its room** (2026-12-08). The body
  scrolls, so it clips, and a control that fills it had its ring cut off
  at the sides: the editor of a filter bar showed it. The body reaches
  into the panel's padding by the ring's width and offset and pads that
  back, so its content stands where the panel's padding puts it. Tested by
  measuring, in the three browsers.
- **No arrow.** The default look has none, and it complicates flipping.
  It can be added later without changing this API.
- **No methods.** v0 had none either; `open` is enough.
- Carried over from v0: built on the native popover mechanism for the top
  layer. It is positioned from script in every browser; see the
  [positioning engine](../engines/positioning.md#decisions).
- **The panel is a manual popover.** It takes the top layer from the browser
  and nothing else: every way of closing goes through the layer engine, so
  that each has a reason and each can be refused. The browser's own light
  dismiss would close it without asking.
- **Closed on the server, whatever `open` says.** A layer exists only in a
  browser. With `open` set, the trigger is rendered saying it is expanded and
  the panel arrives on hydration; with `keepMounted`, the kept content arrives
  then as well.
- **The default offset is a token.** With `offset` left out the gap is `--ui-
  popover-offset`, and `--ui-popup-offset` where that is not set, read where
  the panel stands. A number given as the prop is in pixels. (Until phase 4
  the token measured as zero, because it was read while the panel was still
  closed, and a popover stood against its trigger. See the
  [positioning](../engines/positioning.md) engine's corrections.)
- **Tabbing out goes on in page order from the trigger**: past the last
  element to what follows the trigger, and before the first element back to
  the trigger, where the popover stays open. The panel is rendered beside its
  trigger, but the engine does not depend on that.
- **One surface, with two boxes inside that are always there.** The element in
  the top layer is the popover, or as a sheet the `sheet` with the dialog
  role. The content stands in the inner of the two boxes in both, so content
  that is kept mounted keeps its state from one presentation to the next. As a
  sheet the outer box is `sheet.body` and the inner one is the popover as a
  plain container. (D30)
- **`class` lands on the element named `popover`** in both presentations: the
  surface when anchored, the container inside the sheet's body otherwise.
  Other attributes go to the surface. `classes.title` and `classes.body` style
  the popover's own title and body, which the sheet presentation does not
  render.
- **As a sheet, a text field that would be first leaves focus on the sheet**,
  as in a `Sheet`. Anchored, focus goes to the field as before.

## Acceptance checklist

- [x] Trigger toggles; `aria-expanded` and `aria-controls` follow.
- [x] `bind:open` opens and closes; a function binding can refuse a close.
- [x] `onopenchange` reports each close reason, and does not fire for
      changes made through the prop.
- [x] Escape, outside press and focus-out each close it, and each can be
      disabled.
- [x] Nested popover: Escape closes only the inner one; a press inside the
      inner one keeps the outer one open.
- [x] Opening an unrelated popover closes the current one.
- [x] Focus goes in on open (`autofocus`, first focusable, panel) and back
      to the trigger on close; not stolen back when the user clicked
      another control.
- [x] Every placement positions correctly; flips and shifts at viewport
      edges; `data-placement` reports the result.
- [x] Follows the anchor on scroll and resize; hidden while the anchor is
      out of view, except while the panel contains focus.
- [x] Works inside a scroll container, inside a `Dialog`, and with an
      `AnchorRect`.
- [x] Compact viewport: opens as a sheet with backdrop, focus trap, scroll
      lock, swipe to dismiss and a close button; presentation does not
      change while open.
- [x] Content is unmounted while closed; `keepMounted` keeps it.
- [x] Renders nothing visible on the server and hydrates without warnings.
- [x] No movement with reduced motion.
      By emulation against the playground, in the three engines.

## Open questions

| #   | Question                                                                                                | Leaning                                              |
| --- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| P1  | Should the sheet always show a close button, or only when there is no other way out inside the content? | Always. Predictable, and required without gestures.  |
| P2  | Default `placement`: `bottom` (centered, as in v0) or `bottom-start`?                                   | `bottom`. `Select` and `Menu` set their own default. |
