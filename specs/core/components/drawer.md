# Drawer

Status: Approved · Tier 1.0 · Phase 3 · v0: new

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
| Panel       | `drawer`             | `<dialog>`     | The root and target element. Lives in the top layer.      |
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

Rest props go to the panel. The props type extends `HTMLDialogAttributes`;
`open` is redefined as the bindable below, and `title` as the visible
heading (not the HTML tooltip attribute).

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
| `ref`                 | `HTMLDialogElement \| null`                                                    | `null`    | Bindable. `null` while closed.                                                         |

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
- Stays clear of the on-screen keyboard and keeps the focused field in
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
- The surface is a `<dialog>` element with `aria-modal="true"`; its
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

`size` is extendable through `recipes.drawer.sizes` and the `DrawerSizes`
interface.

**Component tokens**: `--ui-drawer-size-sm`, `--ui-drawer-size-md`,
`--ui-drawer-size-lg`, `--ui-drawer-gap` (the strip of backdrop always left
visible).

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

## Acceptance checklist

- [ ] Opens from the trigger and from `bind:open`; a function binding can
      refuse a close.
- [ ] Each `side` attaches to its edge and slides from it; each `size`
      gives its width or height.
- [ ] `Escape`, backdrop press, close button and swipe each close it with
      the right reason; the `closeOn…` props and `closeButton` work.
- [ ] `onopenchange` does not fire for changes made through the prop.
- [ ] The page behind is inert and does not scroll; no layout shift.
- [ ] Header and footer stay fixed while the body scrolls.
- [ ] Focus goes in on open, cycles, and returns on close.
- [ ] A drawer over a dialog and a dialog over a drawer both stack
      correctly.
- [ ] Popups inside work; `Escape` closes them first.
- [ ] Swipe: follows the finger, closes past the threshold, settles back
      otherwise and when refused; inner scrolling takes precedence until
      the content is at its start.
- [ ] Compact viewport: side drawers take the width minus the strip.
- [ ] Safe areas respected; stays clear of the on-screen keyboard; the
      system back gesture still works with a left drawer.
- [ ] Named by `title` or `aria-label`; development warning without.
- [ ] Renders nothing but the trigger on the server; hydrates without
      warnings.
- [ ] No sliding with reduced motion.

## Open questions

| #   | Question                                                                    | Leaning                                                                                    |
| --- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| DR1 | Should there be a non-modal mode (the page stays usable beside the drawer)? | No. That is a layout concern for `@privaty/ui-layouts`.                                    |
| DR2 | Are `top` and `bottom` worth keeping, given `Sheet`?                        | Keep them: they cost one recipe entry each and `Side` already has them. Revisit if unused. |
