# Sheet

Status: Built (2026-12-03) · Tier 1.0 · Phase 3 · v0: new

## Purpose

A modal panel that rises from the bottom edge of the screen and is as tall
as its content needs, up to a limit. It is the touch-friendly place for a
short list of choices, a few fields or some details.

`Sheet` has two jobs:

1. It is a component of its own, for content a project wants in a bottom
   sheet.
2. It is the surface every anchored popup uses in its sheet presentation
   ([presentation engine](../engines/presentation.md)). A `Select`, a
   `Menu` or a `DatePicker` on a compact viewport opens in this surface,
   with this behavior and this look. What is written here under
   [The surface](#the-surface) applies to all of them.

Use something else when:

| Need                                             | Use                                                              |
| ------------------------------------------------ | ---------------------------------------------------------------- |
| A popup that is a sheet only on small screens    | `Popover` (or the chooser itself); `presentation="auto"` does it |
| A decision the user must not dismiss by accident | `Dialog`, `ConfirmDialog`                                        |
| A tall panel from the side                       | `Drawer`                                                         |

## Anatomy

| Part        | `data-ui`           | Element        | Notes                                                     |
| ----------- | ------------------- | -------------- | --------------------------------------------------------- |
| Trigger     | —                   | the consumer's | Rendered by the `trigger` snippet. Not wrapped.           |
| Surface     | `sheet`             | `<div>`        | The root and target element. Lives in the top layer.      |
| Backdrop    | `sheet.backdrop`    | —              | Covers the page behind.                                   |
| Handle      | `sheet.handle`      | `<div>`        | The drag handle at the top edge.                          |
| Header      | `sheet.header`      | `<div>`        | Holds title, description and close. Does not scroll.      |
| Title       | `sheet.title`       | `<h2>`         | Only when `title` is given.                               |
| Description | `sheet.description` | `<p>`          | Only when `description` is given.                         |
| Close       | `sheet.close`       | `<button>`     | Always present.                                           |
| Body        | `sheet.body`        | `<div>`        | Holds `children`. The part that scrolls.                  |
| Footer      | `sheet.footer`      | `<div>`        | Only when the `footer` snippet is given. Does not scroll. |

A popup in its sheet presentation takes on this chrome and uses these same
parts under these same names (`sheet.handle`, `sheet.title`, `sheet.close`,
…). The popup component has no parts of its own for the chrome; its own
content (a popover's body, a menu's list, a select's listbox) sits in
`sheet.body` and keeps its name and content role. The header also takes a
control of the popup's own where it has one (a menu's back control), and
the footer takes the popup's `footer` and its clear action
([presentation](../engines/presentation.md#what-changes-in-the-sheet-presentation)).

## API

### Types

```ts
type SheetCloseReason = "trigger" | "escape" | "outside-press" | "close-button" | "swipe";
```

### Props

Rest props go to the surface. The props type extends
`HTMLDialogAttributes`; `open` is redefined as the bindable below, and
`title` as the visible heading (not the HTML tooltip attribute).

| Prop                  | Type                                                                                     | Default  | Notes                                                                              |
| --------------------- | ---------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------- |
| `open`                | `boolean`                                                                                | `false`  | Bindable.                                                                          |
| `title`               | `string \| Snippet`                                                                      | —        | The sheet's heading; names it. Without it, pass `aria-label` or `aria-labelledby`. |
| `description`         | `string \| Snippet`                                                                      | —        | Supporting text under the title.                                                   |
| `closeOnEscape`       | `boolean`                                                                                | `true`   | Overlay contract.                                                                  |
| `closeOnOutsidePress` | `boolean`                                                                                | `true`   | A press on the backdrop closes it.                                                 |
| `initialFocus`        | `"auto" \| "none" \| (() => HTMLElement \| null)`                                        | `"auto"` | See [Focus](#focus).                                                               |
| `returnFocus`         | `boolean`                                                                                | `true`   | [Focus scope](../engines/focus-scope.md#returning-focus).                          |
| `keepMounted`         | `boolean`                                                                                | `false`  | Overlay contract.                                                                  |
| `class`               | `ClassValue`                                                                             | —        | Surface.                                                                           |
| `classes`             | parts: `backdrop`, `handle`, `header`, `title`, `description`, `close`, `body`, `footer` | —        |                                                                                    |
| `ref`                 | `HTMLDialogElement \| null`                                                              | `null`   | Bindable. `null` while closed.                                                     |

Not available: `size` (the height follows the content), `side` (always the
bottom), `closeButton` (always shown), the positioning props and
`presentation`.

### Snippets

| Snippet    | Argument          | Notes                                                                                                    |
| ---------- | ----------------- | -------------------------------------------------------------------------------------------------------- |
| `trigger`  | `{ props, open }` | Optional. The [trigger contract](../../conventions.md#the-trigger-snippet). Omit it and use `bind:open`. |
| `children` | `{ close }`       | Required. The body.                                                                                      |
| `footer`   | `{ close }`       | Optional. Fixed at the bottom of the sheet, above the safe area.                                         |

`close()` closes the sheet and is reported as `close-button`.

### Callbacks

| Callback       | Arguments                              | Notes                     |
| -------------- | -------------------------------------- | ------------------------- |
| `onopenchange` | `(open, { reason: SheetCloseReason })` | User-caused changes only. |

### Exported methods

None. Open and close through `open`.

## Behavior

A sheet is a **modal** layer
([layers](../engines/layers.md#modal-behavior)): the page behind is inert,
page scroll is locked, a backdrop covers the page and focus is trapped.

### The surface

This is the contract shared with every popup's sheet presentation.

- **Position and size.** Attached to the bottom edge. As wide as the
  viewport, up to a maximum width beyond which it is centered. As tall as
  its content, up to `--ui-sheet-max-height`.
- **Regions.** The handle and header stay at the top and the footer at the
  bottom. The body scrolls between them. Popups add their own fixed
  regions (a search field under the header) the same way. An edge of the
  body that has more beyond it fades, and a gap stays clear between the
  body and the header and footer (`--ui-modal-gap`), as in a
  [`Drawer`](drawer.md#layout).
- **Heading.** The `title` (for a form control's popup, the field's
  `label`) is shown as the sheet's heading, with the close button beside
  it.
- **Close button.** Always present, so there is always a way out that
  needs no gesture.
- **Handle.** A visual cue that the sheet can be dragged. Tapping it
  closes the sheet (`reason: "close-button"`, the same as the button it
  duplicates). It is not a tab stop and is hidden from assistive
  technology, because the close button does the same.
- **Swipe down.** Dragging the handle or header, or the body when it is
  scrolled to its top, moves the sheet with the finger. Letting go past
  the distance or speed threshold closes it (`reason: "swipe"`), otherwise
  it settles back ([gestures](../engines/gestures.md#swipe-to-dismiss)).
  The backdrop fades with the drag. Dragging upward is resisted; a sheet
  does not grow.
- **Scrolling.** The body scrolls on its own and does not scroll the page
  or pull the browser's refresh gesture.
- **Safe areas.** The bottom of the sheet (the footer, or the body's end) is
  padded for the home indicator; the sides for notches in landscape. Below its
  edge the sheet goes on in its own color, by `--ui-modal-overhang`: a browser
  that draws the page under its toolbar and around its keyboard has the sheet
  there, and not the page. That part is paint only and is not part of the
  sheet's size.
- **On-screen keyboard.** The sheet stays above the keyboard, shrinks if it
  has to, and keeps the focused field visible. The keyboard resizes only the
  visual viewport, which CSS units and fixed positioning do not follow, and
  the browser may pan it. The sheet's place and maximum height are taken from
  `--ui-visual-viewport-top` and `--ui-visual-viewport-height`, which the
  [layers engine](../engines/layers.md#modal-behavior) publishes.
- **Rows** inside (options, menu items) are at least `--ui-hit-target`
  tall.
- **A popup opened from inside a sheet** is itself a sheet on a compact
  viewport and sits above the first one
  ([presentation](../engines/presentation.md#choosing-a-presentation)).

### Opening and closing

- Opens when the trigger is activated or `open` becomes `true`.
- Closes on `Escape`, a press on the backdrop, the close button, a tap on
  the handle, a swipe down, and through `close()` or `open`.
  `closeOnEscape` and `closeOnOutsidePress` switch the first two off. The
  close button and the swipe cannot be switched off.
- To refuse a close, use a function binding on `open`. A refused swipe
  settles the sheet back.
- `Escape` is handled by the layers engine, not by the browser: a modal
  surface opts out of the browser's own close handling. Preventing a
  dialog's native `cancel` event does not reliably keep it open (a
  repeated `Escape` closes it anyway), so neither `closeOnEscape={false}`
  nor a refused close relies on that event.
- Content is mounted when it opens and removed after the exit transition,
  unless `keepMounted`.

### Focus

- On open, focus goes into the sheet by the
  [focus scope](../engines/focus-scope.md#initial-focus) rules, with one
  difference: a text input is not chosen automatically, so opening a sheet
  does not raise the on-screen keyboard. When the first focusable element
  is such a text input, the sheet's surface takes focus instead, so
  reading starts at the heading and the fields follow in order; focus does
  not skip past the fields to a later control. Mark an input `autofocus`,
  or pass `initialFocus`, when typing is the point.
- The close button follows the heading in the DOM, so the reading and tab
  order match what is seen and a screen-reader user reaches it without
  passing every row. It is skipped by initial focus while anything else in
  the sheet can take it.
- `Tab` cycles inside. On close, focus returns to the element that had it
  before.
- Focus returns when the surface has left the top layer, at the end of the
  exit transition: until then the trigger is still inert in some browsers.
  Keys pressed during the exit are ignored; they are not delivered to the
  page behind.

### Larger screens

`Sheet` is a bottom sheet at every viewport width. It does not turn into a
dialog or a popover on a large screen; it is capped at its maximum width
and centered on the bottom edge. Content that should be a popover on large
screens and a sheet on small ones is a `Popover`.

### Motion

Slides up from the bottom edge and down again, with the backdrop fading
([presence](../engines/presence.md#default-motion)), over
`--ui-duration-slow`. While dragged, its position is `--ui-drag-offset`
and the exit continues from there. With reduced motion it appears and
disappears without sliding; dragging still works.

### Server rendering

Nothing of a closed sheet is rendered except its trigger. A sheet whose
`open` starts as `true` opens after hydration.

## Keyboard

| Where   | Key                | Action                                                                                  |
| ------- | ------------------ | --------------------------------------------------------------------------------------- |
| Trigger | `Enter`, `Space`   | Opens the sheet.                                                                        |
| Sheet   | `Tab`, `Shift+Tab` | Cycles through the sheet's focusable elements.                                          |
| Sheet   | `Escape`           | Closes the sheet and returns focus, unless a popup inside is open; then it closes that. |

## Accessibility

- Follows the ARIA dialog (modal) pattern.
- The surface is a `<div>` with `role="dialog"` and `aria-modal="true"`.
  Its modality is the layers engine's: the top layer plus an inert page
  ([layers](../engines/layers.md#modal-behavior)).
- Named by its `title`, or by `aria-label` / `aria-labelledby`.
  Development warning when it has no name.
- `description` is linked with `aria-describedby`.
- The trigger receives `aria-haspopup="dialog"` through the trigger props.
- The close button's name comes from config. It is the non-gesture
  equivalent of the swipe
  ([conventions §11](../../conventions.md#11-responsive-and-touch)).
- The handle is decorative for assistive technology.

## Forms

None of its own. As in [`Dialog`](./dialog.md#forms-inside-a-dialog).

## Styling hooks

**Attributes on the surface**: `data-ui="sheet"`, `data-state`. While being
dragged: `data-dragging`.

**Recipe** (`recipes.sheet`), the shared
[`sheet`](../foundations/recipes.md#shared-recipes) recipe:

| Key                                                               | Styles                                                                                                                            |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `base`                                                            | The raised surface: background, top corners (`--ui-radius-popup`), shadow, maximum height and width, safe-area padding, the slide |
| `parts.handle`                                                    | The drag handle                                                                                                                   |
| `parts.header`, `parts.title`, `parts.description`, `parts.close` | The heading row                                                                                                                   |
| `parts.body`                                                      | The scrolling area                                                                                                                |
| `parts.footer`                                                    | The fixed bottom area                                                                                                             |

Draws on the shared `backdrop` recipe. Padding is `--ui-modal-padding`,
the shadow `--ui-shadow-modal`.

Because every popup's sheet presentation uses this recipe, restyling it
restyles every bottom sheet in a project.

**Tokens**: `--ui-sheet-max-height` (a
[global token](../foundations/tokens.md#space-and-size)), and the component
tokens `--ui-sheet-max-width`, `--ui-modal-overhang` (a viewport's
height; shared with `Drawer`) and `--ui-modal-gap` (shared with `Dialog`
and `Drawer`).

**Attributes on the body**: `data-shadows`, and `data-overflow-top` and
`data-overflow-bottom` while that edge has more beyond it.

## Configuration

- `defaults.Sheet` — default props.
- Labels: `labels.sheet.close` ("Close"). Popups in their sheet
  presentation use this label too, unless they have their own.
- Icons: `close`.

## Usage sketches

```svelte
<Sheet title="Share">
  {#snippet trigger({ props })}
    <Button {...props} icon={ShareIcon}>Share</Button>
  {/snippet}

  {#snippet children({ close })}
    <ShareTargets onpick={close} />
  {/snippet}
</Sheet>
```

```svelte
<!-- Opened from code, with a fixed action at the bottom -->
<Sheet bind:open={sorting} title="Sort by">
  {#snippet children()}
    <RadioGroup label="Sort by" labelPlacement="hidden" options={sortOptions} bind:value={sort} />
  {/snippet}

  {#snippet footer({ close })}
    <Button variant="primary" class="w-full" onclick={close}>Done</Button>
  {/snippet}
</Sheet>
```

## Decisions

- **One sheet surface for the whole library.** The component and the
  popups' sheet presentation are the same surface and the same recipe, so
  a project never sees two kinds of bottom sheet.
- **The close button is always there** (`Popover` open question P1). A
  gesture is never the only way to do something, and a sheet whose content
  happens to have no Done button would otherwise trap a keyboard user who
  has `closeOnEscape` off.
- **Swipe cannot be switched off.** A sheet that does not respond to being
  dragged down feels broken. A close that must not happen is refused
  through the `open` binding, and the sheet settles back.
- **The handle is not a second close button for the keyboard.** One tab
  stop for closing is enough; the handle stays a pointer affordance.
- **No snap points in 1.0.** Half-height and full-height stops need their
  own gesture rules and a way to bind the current stop. The height
  follows the content, which covers the catalogue's needs (see SH1).
- **No `size`.** Content decides the height; `--ui-sheet-max-height` caps
  it.
- **Always a bottom sheet.** The adaptive behavior belongs to the popups
  through `presentation`; a component that is sometimes a sheet and
  sometimes something else would duplicate it (see SH2).
- **No keyboard raised on open** unless asked for
  ([focus scope](../engines/focus-scope.md#initial-focus)).
- **The surface is a `<div>` with the dialog role**, as every modal of the
  library is: a `<dialog>` shown as a popover is focused by the browser's own
  rules, after the library's. (Correction made while building, D30.)
- **The header is the one `Dialog` and `Drawer` have**, with the handle above
  it. The handle and the header are what a mouse drags the sheet by.
- **A text field that would be first leaves focus on the sheet itself**, also
  when another control follows it: starting on a later control would skip what
  comes before it.
- **The sheet stands on the bottom edge of the visual viewport**, and its
  height is capped by that viewport less the top safe area as well as by
  `--ui-sheet-max-height`.
- **The sheet goes on below its edge, as paint.** An iPhone draws the page
  under its toolbar and around its keyboard; a sheet that ended at the
  keyboard's top left a strip of the page between the two. The part below is a
  pseudo-element, so the sheet's own box, its size and its swipe distance are
  what they were.
- **Nothing of the sheet is clipped.** A popover scrolls by the browser's own
  styles and would scroll down to the part below, so its overflow is said:
  visible. Clipping one way only does not do, because WebKit then clips both
  ways at the rounded corners.
- **It moves to its place above the keyboard with its transition**, since a
  browser reports the keyboard only when it is up.
- **It rides the keyboard by standing on it.** It is placed and sized by the
  visual viewport, where a dialog keeps its size and gets a smaller room. The
  [layers engine](../engines/layers.md#modal-behavior) has both.

## Acceptance checklist

- [x] Opens from the trigger and from `bind:open`; a function binding can
      refuse a close.
- [x] `Escape`, backdrop press, close button, handle tap and swipe each
      close it with the right reason; `closeOnEscape` and
      `closeOnOutsidePress` work.
- [x] `onopenchange` does not fire for changes made through the prop.
- [x] Height follows the content up to the maximum; header and footer stay
      fixed while the body scrolls.
- [x] Swipe: follows the finger, closes past the threshold, settles back
      otherwise and when refused; starts from the body only when it is at
      its top; the backdrop fades with it.
- [ ] Scrolling the body never scrolls the page or triggers
      pull-to-refresh.
      The body contains its overscroll and the page is locked, which is tested.
      The pull to refresh itself is a phone's.
- [ ] Safe areas are padded on a device with a home indicator.
      Not measurable in the test browsers.
      The part below the edge is tested: its size, its color, and that the sheet
      is no taller for it. In the iOS Simulator the strip under the sheet's
      edge is read off a screenshot. With the keyboard up it has the
      sheet's color down to the keyboard's bar. Without the keyboard it has
      the page's (SH3). The padding itself is not measured there.
- [x] With the on-screen keyboard open, the sheet stays above it and the
      focused field is visible. Tested against a faked visual viewport,
      resized and panned, in the three engines. A real keyboard is Safari's
      in the iOS Simulator, on `/keyboard` in the playground, where
      `apps/checks` asks the phone where things stand on its screen: the
      field and the sheet's footer are above the keyboard, the sheet ends
      right above the phone's own bars, and the page is not panned.
- [x] The close button follows the heading in reading and tab order and
      never takes initial focus while something else can.
- [x] A sheet whose first focusable element is a text input opens with
      focus on its surface, not on a later control.
- [x] Initial focus skips text inputs unless `autofocus` or
      `initialFocus` says otherwise; focus cycles and returns on close.
- [x] A `Select` inside a sheet opens as a second sheet above it on a compact
      viewport, and `Escape` closes only that one.
      (`select/select-layers.svelte.test.ts`.)
- [x] On a wide viewport it is centered at its maximum width.
- [x] The surface, behavior and look are identical to a `Popover` with
      `presentation="sheet"`.
- [x] Named by `title` or `aria-label`; development warning without.
- [x] Renders nothing but the trigger on the server; hydrates without
      warnings.
- [x] No sliding with reduced motion; dragging still works.

- [x] The body fades at an edge with more beyond it, with a gap to the
      header and the footer, in a popup's sheet as well.

## Open questions

| #   | Question                                                                                                                                                                                                                                                                                                                                                                                                        | Leaning                                                                                                                                                                                                                                                                                                                                    |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SH1 | Snap points (a half-height stop that can be dragged to full height)?                                                                                                                                                                                                                                                                                                                                            | Not in 1.0. Add when a screen needs a sheet that is browsed, not just answered.                                                                                                                                                                                                                                                            |
| SH2 | Should `Sheet` be able to present as a `Dialog` on larger viewports?                                                                                                                                                                                                                                                                                                                                            | No. Use `getUiViewport()` to choose between the two components where that is wanted.                                                                                                                                                                                                                                                       |
| SH3 | In Safari on iOS 26 the page goes on behind the browser's bar at the bottom. Under a sheet with no keyboard up, that strip has the page's own color, not dimmed and not the sheet's: the simulator's screenshot says so (iPhone 17, iOS 26.5). What stands below the end of the layout viewport is Safari's to paint, and the part of the sheet below its edge is not painted there. Should the sheet reach it? | Leave it. In the light theme the two colors are a shade apart; in the dark theme the strip is darker than the sheet. Reaching it means giving Safari a color to take for its bar, which is the page's to decide and not a component's. The dialog's backdrop shows the other side of it: Safari takes its color, without its transparency. |
