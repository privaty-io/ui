# Drawer

Status: Built (2026-12-03) · Tier 1.0 · Phase 3 · v0: new

## Purpose

A modal panel that slides in from an edge of the screen and takes that
whole edge: a record's details, a longer form, a set of filters, a
navigation menu on a small screen. It gives more room than a dialog and
keeps a strip of the page visible as context.

Use something else when:

| Need                                                | Use                                                     |
| --------------------------------------------------- | ------------------------------------------------------- |
| A short task or a decision                          | `Dialog`                                                |
| A bottom panel on a phone                           | `Sheet`                                                 |
| A side panel that stays open while the page is used | A layout region, not an overlay (`@privaty/ui-layouts`) |
| Something small next to its trigger                 | `Popover`                                               |

## Anatomy

| Part        | `data-ui`            | Element        | Notes                                                     |
| ----------- | -------------------- | -------------- | --------------------------------------------------------- |
| Trigger     | —                    | the consumer's | Rendered by the `trigger` snippet. Not wrapped.           |
| Panel       | `drawer`             | `<div>`        | The root and target element. Lives in the top layer.      |
| Backdrop    | `drawer.backdrop`    | —              | Covers the page behind.                                   |
| Header      | `drawer.header`      | `<div>`        | Holds title and description. Does not scroll.             |
| Title       | `drawer.title`       | `<h2>`         | Only when `title` is given.                               |
| Description | `drawer.description` | `<p>`          | Only when `description` is given.                         |
| Body        | `drawer.body`        | `<div>`        | Holds `children`. The part that scrolls.                  |
| Footer      | `drawer.footer`      | `<div>`        | Only when the `footer` snippet is given. Does not scroll. |
| Close       | `drawer.close`       | `<button>`     | Unless `closeButton` is off.                              |

## API

### Types

```ts
type DrawerCloseReason = "trigger" | "escape" | "outside-press" | "close-button" | "swipe";
```

### Props

Rest props go to the panel. The props type extends the attributes of a
`<div>`; `title` is redefined as the visible heading (not the HTML tooltip
attribute).

| Prop                  | Type                                                                           | Default   | Notes                                                                                  |
| --------------------- | ------------------------------------------------------------------------------ | --------- | -------------------------------------------------------------------------------------- |
| `open`                | `boolean`                                                                      | `false`   | Bindable.                                                                              |
| `side`                | `Side`                                                                         | `"right"` | The edge it is attached to and slides in from.                                         |
| `title`               | `string \| Snippet`                                                            | —         | Visible heading; names the drawer. Without it, pass `aria-label` or `aria-labelledby`. |
| `description`         | `string \| Snippet`                                                            | —         | Supporting text under the title.                                                       |
| `size`                | `Size`                                                                         | `"md"`    | Width for `left` and `right`, height for `top` and `bottom`. Not taken from density.   |
| `closeButton`         | `boolean`                                                                      | `true`    | Shows the close button.                                                                |
| `closeOnEscape`       | `boolean`                                                                      | `true`    | Overlay contract.                                                                      |
| `closeOnOutsidePress` | `boolean`                                                                      | `true`    | A press on the backdrop closes it.                                                     |
| `initialFocus`        | `"auto" \| "none" \| (() => HTMLElement \| null)`                              | `"auto"`  | [Focus scope](../engines/focus-scope.md#initial-focus).                                |
| `returnFocus`         | `boolean`                                                                      | `true`    | [Focus scope](../engines/focus-scope.md#returning-focus).                              |
| `keepMounted`         | `boolean`                                                                      | `false`   | Overlay contract.                                                                      |
| `class`               | `ClassValue`                                                                   | —         | Panel.                                                                                 |
| `classes`             | parts: `backdrop`, `header`, `title`, `description`, `body`, `footer`, `close` | —         |                                                                                        |
| `ref`                 | `HTMLDivElement \| null`                                                       | `null`    | Bindable. `null` while closed.                                                         |

A drawer is attached to an edge, not anchored to an element, so it takes
`side` and none of the positioning props, `presentation` or
`closeOnFocusOut`.

### Snippets

| Snippet    | Argument          | Notes                                                                                                    |
| ---------- | ----------------- | -------------------------------------------------------------------------------------------------------- |
| `trigger`  | `{ props, open }` | Optional. The [trigger contract](../../conventions.md#the-trigger-snippet). Omit it and use `bind:open`. |
| `children` | `{ close }`       | Required. The body.                                                                                      |
| `footer`   | `{ close }`       | Optional. The action row, fixed at the end of the panel.                                                 |

`close()` closes the drawer and is reported as `close-button`.

### Callbacks

| Callback       | Arguments                               | Notes                     |
| -------------- | --------------------------------------- | ------------------------- |
| `onopenchange` | `(open, { reason: DrawerCloseReason })` | User-caused changes only. |

### Exported methods

None. Open and close through `open`.

## Behavior

A drawer is a **modal** layer
([layers](../engines/layers.md#modal-behavior)): the page behind is inert,
page scroll is locked, a backdrop covers the page and focus is trapped.
Opening, closing, layering, focus and forms inside behave as in
[`Dialog`](./dialog.md#behavior), including the close button following the
title in the DOM and being skipped by initial focus. What differs:

### Layout

- Attached to its `side`, filling that edge from end to end.
- `left` and `right`: the `size`'s width, never wider than the viewport
  minus a strip that keeps the backdrop reachable. `top` and `bottom`: the
  `size`'s height, never taller than the viewport minus the same strip.
- The header and footer stay in place; the body scrolls between them.
- An edge of the body that has more beyond it fades, as a `ScrollArea`'s
  does with `shadows`. Between the body and the header above it, and the
  footer below it, a gap stays clear (`--ui-modal-gap`): what scrolls never
  touches the description or the actions. At rest nothing is farther apart
  for it, because the body gives that much of its own padding up.
- Sides are physical in v1 (left-to-right).

### Swipe to dismiss

On touch, dragging the panel toward its own edge moves it with the finger;
letting go past the distance or speed threshold closes it
(`reason: "swipe"`), otherwise it settles back
([gestures](../engines/gestures.md#swipe-to-dismiss)).

- A drag that starts on scrollable content in the dismiss direction
  scrolls that content first; the swipe takes over when the content is at
  its start.
- A close refused through a function binding settles the panel back.
- The close button and `Escape` do the same without a gesture.
- There is no drag handle.

### Small screens and touch

- On a compact viewport a `left` or `right` drawer takes the full width
  minus the backdrop strip, whatever its `size`.
- `top` and `bottom` drawers behave the same at every width. For a bottom
  panel meant for phones, `Sheet` is the component: it has the handle, the
  rounded top and the height that follows its content.
- Padded for device safe areas on the edges it touches.
- Stays clear of the on-screen keyboard and keeps the focused field in view,
  placed and sized from `--ui-visual-viewport-top` and `--ui-visual-viewport-
  height` as a [`Dialog`](./dialog.md#small-screens-and-touch) is. One that
  reaches the bottom goes on below its edge in its own color, as a
  [`Sheet`](./sheet.md#small-screens-and-touch) does.
- Where the pointer is a finger, a text field that would be first leaves
  focus on the drawer itself, as in a [`Sheet`](./sheet.md#focus): the
  keyboard would take half of the drawer the moment it has opened. Mark the
  field `autofocus`, or pass `initialFocus`, when typing is the point. With
  a mouse the field takes focus.
- A finger on the drawer never moves the page behind it, also where the
  body has nothing to scroll ([layers](../engines/layers.md#modal-behavior)).

  view, sized from `--ui-visual-viewport-height` as a
  [`Dialog`](./dialog.md#small-screens-and-touch) is.

- A left-edge drawer does not block the system's back gesture.

### Motion

Slides in from its side and out again, with the backdrop fading
([presence](../engines/presence.md#default-motion)), over
`--ui-duration-slow`. While dragged, the panel's position is
`--ui-drag-offset` and the exit continues from there. With reduced motion
it appears and disappears without sliding.

### Server rendering

Nothing of a closed drawer is rendered except its trigger. A drawer whose
`open` starts as `true` opens after hydration.

## Keyboard

| Where   | Key                | Action                                                                                   |
| ------- | ------------------ | ---------------------------------------------------------------------------------------- |
| Trigger | `Enter`, `Space`   | Opens the drawer.                                                                        |
| Drawer  | `Tab`, `Shift+Tab` | Cycles through the drawer's focusable elements.                                          |
| Drawer  | `Escape`           | Closes the drawer and returns focus, unless a popup inside is open; then it closes that. |
| Drawer  | `Enter` in a field | Submits that field's form.                                                               |

## Accessibility

- Follows the ARIA dialog (modal) pattern.
- The surface is a `<div>` with `role="dialog"` and `aria-modal="true"`; its
  modality, its handling of `Escape` and the moment focus returns are as
  for [`Dialog`](./dialog.md#accessibility).
- Named by its `title`, or by `aria-label` / `aria-labelledby`.
  Development warning when it has no name.
- `description` is linked with `aria-describedby`.
- The trigger receives `aria-haspopup="dialog"` through the trigger props.
- The close button's name comes from config.
- A drawer used for navigation still has the dialog role; the `<nav>`
  landmark goes inside it.

## Forms

None of its own. As in [`Dialog`](./dialog.md#forms-inside-a-dialog).

## Styling hooks

**Attributes on the panel**: `data-ui="drawer"`, `data-state`, `data-side`,
`data-size`.

**Recipe** (`recipes.drawer`):

| Key                                                                                             | Styles                                                                          |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `base`                                                                                          | The raised surface: background, shadow, the column layout                       |
| `sides.left` / `right` / `top` / `bottom`                                                       | Which edge it sits on, which border and corners it has, the direction it slides |
| `sizes.sm` / `md` / `lg`                                                                        | Width or height                                                                 |
| `parts.header`, `parts.title`, `parts.description`, `parts.body`, `parts.footer`, `parts.close` | The parts                                                                       |
| `parts.backdrop`                                                                                | Additions to the shared backdrop                                                |

Draws on the shared [`backdrop`](../foundations/recipes.md#shared-recipes)
recipe. Padding is `--ui-modal-padding`, the shadow `--ui-shadow-modal`.

**Attributes on the body**: `data-shadows`, and `data-overflow-top` and
`data-overflow-bottom` while that edge has more beyond it.

`size` is extendable through `recipes.drawer.sizes` and the `DrawerSizes`
interface.

**Component tokens**: `--ui-drawer-size-sm`, `--ui-drawer-size-md`,
`--ui-drawer-size-lg`, `--ui-drawer-gap` (the strip of backdrop always left
visible), `--ui-modal-gap` (what stays clear between the body and the header
and footer, `0.5rem`; shared with `Dialog` and `Sheet`). The fade is
`--ui-scroll-area-shadow-size`, a `ScrollArea`'s.

## Configuration

- `defaults.Drawer` — default props.
- Labels: `labels.drawer.close` ("Close").
- Icons: `close`.

## Usage sketches

```svelte
<Drawer title="Filters" side="right">
  {#snippet trigger({ props })}
    <Button {...props} icon={FilterIcon}>Filters</Button>
  {/snippet}

  {#snippet children()}
    <FilterForm bind:filters />
  {/snippet}

  {#snippet footer({ close })}
    <Button onclick={reset}>Reset</Button>
    <Button variant="primary" onclick={close}>Show results</Button>
  {/snippet}
</Drawer>
```

```svelte
<!-- No trigger: opened when a row is chosen -->
<Drawer bind:open={showDetails} title={order.number} size="lg">
  <OrderDetails {order} />
</Drawer>
```

## Decisions

- **`side`, not `placement`.** A drawer is attached to an edge of the
  screen; `placement` describes a position relative to an anchor. `side`
  is in the shared vocabulary for exactly this.
- **Always modal.** A panel that stays open beside a usable page is a
  layout region with its own rules for width and focus. Mixing the two in
  one component is where drawer components get complicated (see DR1).
- **`size` means the dimension across the edge** and defaults to `md`, as
  on `Dialog`; density does not touch it.
- **A strip of backdrop always stays.** A full-screen drawer has lost the
  context that makes it a drawer, and leaves no backdrop to tap.
- **No handle.** A handle signals "drag me down" and belongs to `Sheet`.
  Here the whole panel can be swiped and the close button is the visible
  way out.
- **The same shape as `Dialog`** (title, description, body, footer, close)
  so content moves between the two without rewriting.
- **The panel is a `<div>` with the dialog role**, built on the same frame as
  [`Dialog`](./dialog.md#decisions).
- **One border, the one that faces the page.** The other three edges are the
  viewport's.
- **Sizes come from `--ui-drawer-size-sm`, `-md` and `-lg`** (20, 28 and
  40rem), and the strip of backdrop that always stays from `--ui-drawer-gap`
  (3rem).
- **It rides the keyboard by standing on it.** It is placed and sized by the
  visual viewport, where a dialog keeps its size and gets a smaller room. The
  [layers engine](../engines/layers.md#modal-behavior) has both.
- **No keyboard on opening, where the pointer is a finger.** A drawer that
  starts with a text field opened straight into the keyboard on a phone,
  which it fills. It follows the sheet there and keeps the first field for a
  mouse. A dialog still starts in its field with either: it is small, and
  usually about that field. (Correction made while building, D30. Found on an
  iPhone.)

- **It stays in tier 1.0.** Moving it to 1.x was weighed on 2026-12-03, when
  it did badly on a phone beside an on-screen keyboard. The sidebar of
  [`SidebarPage`](../../layouts/components/sidebar-page.md) in
  `@privaty/ui-layouts` is shown in one on a compact viewport, so 1.0 needs
  it.

- **The body's edges fade, and a gap keeps it off the header and the
  footer.** Asked for on 2026-12-03, looking at a drawer on a phone: what
  scrolled stood right against the description and the actions. It is built
  in the frame all modals share, so a `Sheet` and a `Dialog` with a height
  limit have it too. The engine's spec has why the body is no `ScrollArea`.
  (Correction made while building, D30.)

## Acceptance checklist

- [x] Opens from the trigger and from `bind:open`; a function binding can
      refuse a close.
      The binding is `Dialog`'s, and tested there.
- [x] Each `side` attaches to its edge and slides from it; each `size`
      gives its width or height.
- [x] `Escape`, backdrop press, close button and swipe each close it with the
      right reason; the `closeOn…` props and `closeButton` work.
- [x] `onopenchange` does not fire for changes made through the prop.
      As for `Dialog`.
- [x] The page behind is inert and does not scroll; no layout shift.
- [x] Header and footer stay fixed while the body scrolls.
- [x] Focus goes in on open, cycles, and returns on close.
- [x] A drawer over a dialog and a dialog over a drawer both stack
      correctly.
- [x] Popups inside work; `Escape` closes them first.
      As for `Dialog`.
- [x] Swipe: follows the finger, closes past the threshold, settles back
      otherwise and when refused; inner scrolling takes precedence until
      the content is at its start.
      With a finger. A mouse has nothing to drag a drawer by, and its drag
      selects text as anywhere.
- [x] Compact viewport: side drawers take the width minus the strip.
- [ ] Safe areas respected; stays clear of the on-screen keyboard; the system
      back gesture still works with a left drawer.
      Not measurable in the test browsers. The keyboard is tested against a
      faked visual viewport for each side. In the iOS Simulator (an iPhone 17
      on iOS 26.5, Safari, a real touch) on 2026-12-05, for a drawer at the
      side and one at the bottom: it ends right above the keyboard's bar, the
      field that is pressed can be seen and has the focus, the page is not
      panned, and a finger dragged on it leaves the page still. A real iPhone
      showed a drawer that was not right on 2026-12-03, which the Simulator
      does not show. The safe areas and the back gesture are not checked.
- [x] Named by `title` or `aria-label`; development warning without.
      The warning is the shared frame's, tested with `Dialog`.
- [x] Renders nothing but the trigger on the server; hydrates without
      warnings.
- [x] No sliding with reduced motion.
      By emulation against the playground, in the three engines.

- [x] The body fades at an edge with more beyond it, and what scrolls stays
      a gap away from the description and the actions; at rest nothing has
      moved for it.

## Open questions

| #   | Question                                                                    | Leaning                                                                                    |
| --- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| DR1 | Should there be a non-modal mode (the page stays usable beside the drawer)? | No. That is a layout concern for `@privaty/ui-layouts`.                                    |
| DR2 | Are `top` and `bottom` worth keeping, given `Sheet`?                        | Keep them: they cost one recipe entry each and `Side` already has them. Revisit if unused. |
