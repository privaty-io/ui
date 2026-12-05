# Dialog

Status: Built (2026-12-03) · Tier 1.0 · Phase 3 · v0: `Modal`, renamed and reworked

## Purpose

A modal surface in the center of the screen for something the user has to
deal with before going on: a form, a set of details with actions, a choice.
While it is open the rest of the page cannot be used.

Use something else when:

| Need                                                   | Use              |
| ------------------------------------------------------ | ---------------- |
| A yes-or-no question before a consequential action     | `ConfirmDialog`  |
| A panel beside the page, for longer or secondary work  | `Drawer`         |
| A bottom sheet                                         | `Sheet`          |
| Something small next to its trigger, page still usable | `Popover`        |
| A message that needs no response                       | `Toast`, `Alert` |

## Anatomy

| Part        | `data-ui`            | Element        | Notes                                                              |
| ----------- | -------------------- | -------------- | ------------------------------------------------------------------ |
| Trigger     | —                    | the consumer's | Rendered by the `trigger` snippet. Not wrapped.                    |
| Surface     | `dialog`             | `<div>`        | The root and target element. Stands inside the backdrop.           |
| Backdrop    | `dialog.backdrop`    | `<div>`        | In the top layer, over the page. Holds the surface and scrolls it. |
| Header      | `dialog.header`      | `<div>`        | Holds title and description.                                       |
| Title       | `dialog.title`       | `<h2>`         | Only when `title` is given.                                        |
| Description | `dialog.description` | `<p>`          | Only when `description` is given.                                  |
| Body        | `dialog.body`        | `<div>`        | Holds `children`.                                                  |
| Footer      | `dialog.footer`      | `<div>`        | Only when the `footer` snippet is given.                           |
| Close       | `dialog.close`       | `<button>`     | Unless `closeButton` is off. Shown in the header's corner.         |

## API

### Types

```ts
type DialogCloseReason = "trigger" | "escape" | "outside-press" | "close-button";
```

### Props

Rest props go to the surface. The props type extends the attributes of a
`<div>`; `title` is redefined as the visible heading (not the HTML tooltip
attribute).

| Prop                  | Type                                                                           | Default  | Notes                                                                                  |
| --------------------- | ------------------------------------------------------------------------------ | -------- | -------------------------------------------------------------------------------------- |
| `open`                | `boolean`                                                                      | `false`  | Bindable.                                                                              |
| `title`               | `string \| Snippet`                                                            | —        | Visible heading; names the dialog. Without it, pass `aria-label` or `aria-labelledby`. |
| `description`         | `string \| Snippet`                                                            | —        | Supporting text under the title; becomes the dialog's description.                     |
| `size`                | `Size`                                                                         | `"md"`   | Maximum width. Not taken from density. See [Decisions](#decisions).                    |
| `closeButton`         | `boolean`                                                                      | `true`   | Shows the close button.                                                                |
| `closeOnEscape`       | `boolean`                                                                      | `true`   | Overlay contract.                                                                      |
| `closeOnOutsidePress` | `boolean`                                                                      | `true`   | A press on the backdrop closes it.                                                     |
| `initialFocus`        | `"auto" \| "none" \| (() => HTMLElement \| null)`                              | `"auto"` | See [Focus](#focus).                                                                   |
| `returnFocus`         | `boolean`                                                                      | `true`   | [Focus scope](../engines/focus-scope.md#returning-focus).                              |
| `keepMounted`         | `boolean`                                                                      | `false`  | Overlay contract.                                                                      |
| `class`               | `ClassValue`                                                                   | —        | Surface.                                                                               |
| `classes`             | parts: `backdrop`, `header`, `title`, `description`, `body`, `footer`, `close` | —        |                                                                                        |
| `ref`                 | `HTMLDivElement \| null`                                                       | `null`   | Bindable. `null` while closed.                                                         |

A dialog is not anchored, so the positioning props, `presentation` and
`closeOnFocusOut` do not exist here.

### Snippets

| Snippet    | Argument          | Notes                                                                                                    |
| ---------- | ----------------- | -------------------------------------------------------------------------------------------------------- |
| `trigger`  | `{ props, open }` | Optional. The [trigger contract](../../conventions.md#the-trigger-snippet). Omit it and use `bind:open`. |
| `children` | `{ close }`       | Required. The body.                                                                                      |
| `footer`   | `{ close }`       | Optional. The action row, fixed under the body.                                                          |

`close()` closes the dialog and is reported as `close-button`.

### Callbacks

| Callback       | Arguments                               | Notes                     |
| -------------- | --------------------------------------- | ------------------------- |
| `onopenchange` | `(open, { reason: DialogCloseReason })` | User-caused changes only. |

### Exported methods

None. Open and close through `open`.

## Behavior

A dialog is a **modal** layer
([layers](../engines/layers.md#modal-behavior)): the page behind is inert,
page scroll is locked, a backdrop covers the page and focus is trapped.

### Opening and closing

- Opens when the trigger is activated or `open` becomes `true`.
- Closes on `Escape`, on a press on the backdrop, through the close button,
  and through `close()` or `open`. `closeOnEscape` and
  `closeOnOutsidePress` switch the first two off.
- To refuse a close (unsaved changes), use a function binding on `open`.
- `Escape` is handled by the layers engine, not by the browser: a modal
  surface opts out of the browser's own close handling. Preventing a
  dialog's native `cancel` event does not reliably keep it open (a
  repeated `Escape` closes it anyway), so neither `closeOnEscape={false}`
  nor a refused close relies on that event.
- With `closeButton={false}`, `closeOnEscape={false}` and
  `closeOnOutsidePress={false}` the content must offer a way out;
  development warning when the dialog has no focusable element at all.
- Content is mounted when it opens and removed after the exit transition,
  unless `keepMounted`.

### Layout

- Its width is the `size`'s width or the viewport's width minus a margin,
  whichever is smaller.
- It is as tall as its content, with no limit. Its room is the viewport
  inside a margin and the safe areas. While it fits, it stands in the middle
  of the room. Taller than the room, it starts at the room's top and the
  backdrop scrolls it as a whole: the header and the footer go with the
  body, and no part scrolls by itself.
- Each opening starts at the top. Focus that moves to a control out of
  sight scrolls to it, as on a page, and stops a margin from the edge.
- A height limit of its own (`class="max-h-full"`) keeps it inside the
  room. Its body then scrolls between a header and a footer that stay, for
  actions that have to be in sight over long content. An edge of the body
  that has more beyond it fades, and a gap stays clear between the body and
  the header and footer (`--ui-modal-gap`), as in a
  [`Drawer`](drawer.md#layout).
- Scrolling the dialog does not scroll the page.

### Layering

- A dialog opened from inside a dialog sits above it; the lower one is
  inert until the upper one closes.
- Popups inside a dialog (`Select`, `Menu`, `Popover`, pickers) work
  without setup; `Escape` closes the popup first.
- Popups that were open outside the dialog are closed when it opens.
- Toasts must stay visible and usable while it is open. A native modal
  dialog makes everything outside it inert, so this is a requirement with
  a mechanism still to be chosen, both stated in the
  [layers engine](../engines/layers.md#the-top-layer).

### Focus

- On open, focus goes into the dialog by the
  [focus scope](../engines/focus-scope.md#initial-focus) rules: the element
  marked `autofocus`, else the first focusable element, else the surface.
- The close button follows the title in the DOM, so the reading and tab
  order match what is seen (it sits in the header's corner). It is skipped
  by initial focus while anything else in the dialog can take it, so the
  rule above lands on the first control of the content and not on Close.
- A dialog opens at its top wherever focus goes. For long read-only
  content, set `initialFocus` to the surface or the title, so that focus is
  not on a control under the fold.
- `Tab` cycles inside. On close, focus returns to the element that had it
  before the dialog opened.
- Focus returns when the surface has left the top layer, at the end of the
  exit transition: until then the trigger is still inert in some browsers.
  Keys pressed during the exit are ignored; they are not delivered to the
  page behind.

### Forms inside a dialog

- `Enter` in a field submits the form the field belongs to, as anywhere
  else. The dialog does not react to `Enter`.
- A submit button in the `footer` belongs to a form in the body through
  the native `form` attribute, or the whole form, actions included, goes
  in `children`.
- The dialog does not close on submit by itself. The submit handler closes
  it (`close()` or `open = false`) when the submission succeeded.

### Small screens and touch

- There is no separate compact presentation. The same dialog is nearly
  full width.
- An on-screen keyboard makes its room smaller and the dialog no smaller.
  The room ends above the keyboard, wherever the browser has panned to. A
  dialog that fits is in the middle of what is left. One that does not
  starts at its top and scrolls as a whole, behind the keyboard and out
  again. The field that has focus is scrolled into sight, and the page
  behind does not move ([layers](../engines/layers.md#modal-behavior)).
- It is padded for device safe areas.
- A tap on the backdrop closes it (when `closeOnOutsidePress`). There is no
  swipe to dismiss.
- The close button's hit area is at least 44 by 44 px on coarse pointers.

### Motion

Fades in and scales up slightly; fades out. The backdrop fades
([presence](../engines/presence.md#default-motion)). With reduced motion
nothing scales.

### Server rendering

Nothing of a closed dialog is rendered except its trigger. A dialog whose
`open` starts as `true` opens after hydration.

## Keyboard

| Where   | Key                | Action                                                                                   |
| ------- | ------------------ | ---------------------------------------------------------------------------------------- |
| Trigger | `Enter`, `Space`   | Opens the dialog.                                                                        |
| Dialog  | `Tab`, `Shift+Tab` | Cycles through the dialog's focusable elements.                                          |
| Dialog  | `Escape`           | Closes the dialog and returns focus, unless a popup inside is open; then it closes that. |
| Dialog  | `Enter` in a field | Submits that field's form.                                                               |

## Accessibility

- Follows the ARIA dialog (modal) pattern.
- The surface is a `<div>` with `role="dialog"` and `aria-modal="true"`,
  in the top layer. Its modality is built by the layers engine (top layer
  plus an inert page), which is also what keeps toasts and announcements
  usable over it ([layers](../engines/layers.md#modal-behavior)).
- Named by its `title` through `aria-labelledby`, or by `aria-label` /
  `aria-labelledby` from the consumer. Development warning when it has no
  name.
- `description` is linked with `aria-describedby`. Long body content is
  not, so it is not read out in one go on open.
- The trigger receives `aria-haspopup="dialog"` through the trigger props.
- The close button's name comes from config.
- The title is an `<h2>`, whether `title` is a string or a snippet. A
  dialog starts a new context, so its heading level does not depend on the
  page behind it.

## Forms

None of its own. See [Forms inside a dialog](#forms-inside-a-dialog).

## Styling hooks

**Attributes on the surface**: `data-ui="dialog"`, `data-state`,
`data-size`.

**Recipe** (`recipes.dialog`):

| Key                                                                                             | Styles                                                                                    |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `base`                                                                                          | The raised surface: background, border, radius, shadow, the column layout, entry and exit |
| `sizes.sm` / `md` / `lg`                                                                        | Maximum width                                                                             |
| `parts.header`, `parts.title`, `parts.description`, `parts.body`, `parts.footer`, `parts.close` | The parts                                                                                 |
| `parts.backdrop`                                                                                | Additions to the shared backdrop: the room as padding, and what scrolls                   |

Draws on the shared [`backdrop`](../foundations/recipes.md#shared-recipes)
recipe. Padding is `--ui-modal-padding`, the shadow `--ui-shadow-modal`, and
the component token `--ui-modal-gap` is what stays clear between the body
and the header and footer (`0.5rem`; shared with `Drawer` and `Sheet`).

`size` is extendable: a project can add a width through
`recipes.dialog.sizes` and the `DialogSizes` interface
([recipes](../foundations/recipes.md#typing-an-extension)).

**Component tokens**: `--ui-dialog-width-sm`, `--ui-dialog-width-md`,
`--ui-dialog-width-lg`, `--ui-dialog-margin` (the gap kept to the viewport
edges).

## Configuration

- `defaults.Dialog` — default props.
- Labels: `labels.dialog.close` ("Close").
- Icons: `close`.

## Usage sketches

```svelte
<Dialog title="Invite a colleague" description="They get an email with a link.">
  {#snippet trigger({ props })}
    <Button {...props} icon={PlusIcon}>Invite</Button>
  {/snippet}

  {#snippet children({ close })}
    <form id="invite" onsubmit={(event) => send(event).then(close)}>
      <TextInput label="Email" name="email" type="email" autofocus />
    </form>
  {/snippet}

  {#snippet footer({ close })}
    <Button onclick={close}>Cancel</Button>
    <Button variant="primary" type="submit" form="invite">Send invite</Button>
  {/snippet}
</Dialog>
```

```svelte
<!-- No trigger: opened from code. The setter refuses a close while dirty. -->
<Dialog
  title="Edit supplier"
  bind:open={
    () => editing,
    (next) => {
      if (next || !dirty) editing = next;
    }
  }
  size="lg"
>
  <SupplierForm bind:dirty />
</Dialog>
```

## Decisions

- **Renamed from `Modal`** (D9). `Dialog` matches the element and the role,
  and leaves the name `ConfirmDialog` free.
- **`size` means width and defaults to `md`.** Elsewhere `size` is a
  control's height and comes from density. A dialog's width has nothing to
  do with how tightly a region is packed, so density does not touch it.
- **`footer` is a snippet, not a convention inside `children`.** A fixed
  action row under a scrolling body needs to be a separate part.
- **`closeButton` is the only switch for a built-in control.** Named after
  the feature it turns on.
- **The close button sits where it is seen, and initial focus skips it.**
  An earlier draft put it last in the tab order so that initial focus
  would land on the content without a special rule. That made the DOM
  order differ from the visual order, and in a long dialog a screen-reader
  user had to pass everything to reach Close. The skip is now a rule of
  the [focus scope](../engines/focus-scope.md#initial-focus).
- **`close()` reports `close-button`.** A Cancel button in the content is
  the close control as far as a listener is concerned.
- **No compact-viewport sheet.** A dialog asks for a decision; a sheet's
  swipe makes dismissing it too easy, and a surface that changes kind with
  the window width is harder to design content for. A project that wants a
  sheet on phones uses `Sheet` (see DG1).
- **`Escape` is configurable.** v0 left it to the browser, so it could not
  be switched off.
- **The engine owns dismissal.** v0 mixed the browser's own closing with a
  backdrop click test on the element; v1 routes every close through the
  [layers engine](../engines/layers.md), with a reason.
- **Mounted only while open.** v0 kept the content in the DOM. Use
  `keepMounted` to preserve inner state between openings.
- **`lightDismiss` is now `closeOnOutsidePress`** (renames table).
- Carried over from v0: the optional
  trigger with `bind:open` as the alternative, the title as the accessible
  name, the close button's name from config.
- **The surface is a `<div>` with the dialog role**, not the `<dialog>`
  element v0 used; the [layers engine](../engines/layers.md#decisions) has
  why. `ref` is an `HTMLDivElement`, and `open` is only the component's prop.
- **The close button is not where focus starts** while the content has
  anything else that takes it, including when the content's first control
  comes after it in the page. With nothing else, it is.
- **Width comes from `--ui-dialog-width-sm`, `-md` and `-lg`** (24, 32 and
  48rem), and the distance kept from the viewport's edges from `--ui-dialog-
  margin` (1rem).
- **A dialog may be taller than the screen.** It was limited to the
  viewport, with a body that scrolled between its header and its footer. An
  on-screen keyboard then pressed it into a strip; and left to the browser
  instead, iOS panned past the end of the page, where nothing is drawn. It
  is now as tall as its content, and its backdrop scrolls it as a whole. The
  room it is centered in is the backdrop's padding, so a keyboard changes
  the room and never the dialog. A height limit of its own brings the
  scrolling body back. (Corrections made while building, D30. Found on an
  iPhone.)
- **The surface is written inside the backdrop**, which is the one popover
  of a dialog. What scrolls a thing has to hold it. A press on the backdrop
  beside the dialog is still a press outside; one on the backdrop's
  scrollbar is not.
- **The room is counted in `dvh`.** Padding cannot be a percentage of a
  height, and `100dvh` is what a fixed element is laid out in, with a
  keyboard up as well. (Read off an iPhone.)
- **Something stands in the room below the dialog.** The room is the
  backdrop's padding, and Safari on iOS counts no end padding of a flex box
  into what the box scrolls. A dialog that fitted the screen and reached
  behind the keyboard could then not be scrolled out from behind it: the
  backdrop was 714 px tall and had 714 px to scroll, with a field 150 px
  under the keyboard. A pseudo-element as tall as the padding now stands in
  it, with a negative margin of the same size, so it takes no room and the
  padding is scrolled everywhere. No test browser shows the difference:
  Playwright's WebKit counts the padding. (Corrected on 2026-12-05. Found in
  the iOS Simulator, which now presses the last field of a tall dialog and
  asks the phone whether it can be seen.)

## Acceptance checklist

- [x] Trigger opens; `bind:open` opens and closes; a function binding can
      refuse a close.
- [x] `Escape`, backdrop press and the close button each close it with the
      right reason; `closeOnEscape` and `closeOnOutsidePress` disable
      theirs; `closeButton={false}` removes the button.
- [x] `onopenchange` does not fire for changes made through the prop.
- [x] The page behind is inert and does not scroll; no layout shift when
      the scroll lock engages.
- [x] In the middle while it fits; taller than the room it starts at the
      top and scrolls as a whole, and opens at the top each time. With a
      height limit of its own the body scrolls between a header and a footer
      that stay.
- [x] Initial focus: `autofocus`, else first focusable in the content, else
      the surface; never the close button when the content has a control.
- [x] `Tab` cycles; focus returns to the trigger on close, and is not
      pulled back when the close came from focusing something else.
- [x] A dialog over a dialog: the lower one is inert and gets focus back.
- [x] A `Select` and a `Popover` inside work; `Escape` closes them first.
      (`select/select-layers.svelte.test.ts`, for a `Select` in a dialog and
      in a popover.)
- [x] A toast shown while the dialog is open is visible and operable. (Tested
      with the `Toaster`, in `toast/toaster-reach.svelte.test.ts`.)
- [x] `Enter` in a field submits its form; a footer button with `form`
      submits the body's form.
- [x] Named by `title` or `aria-label`; development warning without
      either; `description` linked.
- [x] Each `size` gives its width; a narrow viewport limits it.
- [x] With an on-screen keyboard open it is no smaller: in the middle of the
      room above the keyboard while it fits, scrolling as a whole when it does
      not, with the focused field in sight and the page behind where it was.
      Tested against a faked visual viewport in the three engines, in both
      ways browsers count places. In the iOS Simulator (an iPhone 17 on iOS
      26.5, Safari, a real touch) on 2026-12-05: it stands in the middle of
      the room above the keyboard, a taller one is scrolled as a whole by a
      finger, its last field is brought into sight when it is pressed, and the
      page is panned for none of it. How it feels under a hand is a phone's.
- [x] Content unmounted while closed; `keepMounted` keeps it and it is not
      reachable.
- [x] Renders nothing but the trigger on the server; hydrates without
      warnings.
- [x] No scaling with reduced motion.
      By emulation against the playground, in the three engines.

- [x] With a height limit, the body fades at an edge with more beyond it and
      stays a gap away from the header and the footer.

## Open questions

| #   | Question                                                                                    | Leaning                                                                                              |
| --- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| DG1 | Should `Dialog` take `presentation`, so it can become a bottom sheet on a compact viewport? | No. Keep the dialog a dialog; revisit if real screens show centered dialogs working badly on phones. |
| DG2 | Should there be a full-screen size?                                                         | Not built in. A project adds one through `recipes.dialog.sizes`.                                     |
