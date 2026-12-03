# LoadingOverlay

Status: Built (2026-12-03) · Tier 1.0 · Phase 3 · v0: the tables' loading veil,
moved to core

## Purpose

A veil over a region while the content in it is being reloaded: a table
fetching the next page, a tile refreshing its figures, a form being saved
and re-read. The old content stays where it is, dimmed and not operable,
so nothing jumps and the user sees what is being replaced.

**Overlay or skeleton.** A [`Skeleton`](./skeleton.md) stands in for
content that has never been shown (the first load). A `LoadingOverlay`
covers content that is already on screen (every load after that).

Use something else when:

| Need                                     | Use                         |
| ---------------------------------------- | --------------------------- |
| The first load, with nothing to show yet | [`Skeleton`](./skeleton.md) |
| A small "busy" signal next to something  | [`Spinner`](./spinner.md)   |
| One button or control that is busy       | Its own `loading` prop      |
| Progress that can be measured            | [`Progress`](./progress.md) |
| Blocking the whole page for a decision   | [`Dialog`](./dialog.md)     |

## Anatomy

| Part    | `data-ui`                 | Element  | Notes                                                                                         |
| ------- | ------------------------- | -------- | --------------------------------------------------------------------------------------------- |
| Root    | `loading-overlay`         | `<div>`  | The target element. Wraps the region and is what the veil covers. A `group` when it is named. |
| Content | `loading-overlay.content` | `<div>`  | Holds `children`. Inert and `aria-busy` while loading.                                        |
| Veil    | `loading-overlay.veil`    | `<div>`  | Covers the root while loading. Decorative.                                                    |
| Spinner | `loading-overlay.spinner` | wrapper  | A decorative [`Spinner`](./spinner.md) in the veil.                                           |
| Status  | `loading-overlay.status`  | `<span>` | Visually hidden. Holds the message while loading. Plain text, not a live region.              |

## API

### Types

None.

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLDivElement>`.

| Prop        | Type                                          | Default                       | Notes                                                                                              |
| ----------- | --------------------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------- |
| `loading`   | `boolean`                                     | `false`                       | The region is being reloaded.                                                                      |
| `label`     | `string`                                      | `labels.loadingOverlay.label` | The status message that is announced; not the region's name. Say what is loading when it is known. |
| `doneLabel` | `string`                                      | —                             | Announced when loading ends. Omit it when the new content speaks for itself.                       |
| `size`      | `Size`                                        | `"lg"`                        | The spinner's size.                                                                                |
| `children`  | `Snippet`                                     | required                      | The region.                                                                                        |
| `class`     | `ClassValue`                                  | —                             | Root.                                                                                              |
| `classes`   | parts: `content`, `veil`, `spinner`, `status` | —                             |                                                                                                    |
| `ref`       | `HTMLDivElement \| null`                      | `null`                        | Bindable.                                                                                          |

### Snippets

Only `children`.

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Not loading**: the root is a plain wrapper. It adds nothing visible and
  does not change the layout of its content.
- **Loading starts**: the content becomes inert at once, so nothing in it
  can be pressed, focused or typed into, and a second activation cannot
  slip in.
- **The veil and spinner appear after the spinner delay**
  (`--ui-delay-spinner`), so a reload that finishes quickly shows no
  flicker. The content dims at the same moment.
- **Content stays mounted and visible.** Scroll position, expanded rows,
  half-typed input and the region's size are all kept.
- **The spinner stays in view.** In a region taller than the viewport it
  sits in the middle of the part that is on screen, not in the middle of
  the whole region.
- **Loading ends**: the veil fades out, the content is operable again.
- **Focus.** If focus was inside the region when loading started, it moves
  to the root (which is focusable from script only), so it is not lost to
  the page. When loading ends, focus returns to the element that had it if
  that element is still there and focusable; otherwise it stays on the
  root.
- **Nested overlays**: an inner one adds nothing while an outer one is
  loading; one veil is shown.
- **Popups opened from inside.** A popup (a `Select`'s list, a `Popover`,
  a `Menu`) whose trigger is in the content is closed when loading starts:
  left open it would be inert but still painted, because a top-layer
  element keeps its place in the DOM. A modal (`Dialog`, `Drawer`,
  `Sheet`) opened from inside stays open and usable: the region gives up
  its own inertness while the topmost modal stands inside it, and that
  modal makes everything around itself inert, the rest of the region
  included.
- **Motion.** The veil fades with `--ui-duration-normal`. With reduced
  motion it appears and disappears at once.
- **Server rendering.** A region rendered with `loading` already true is
  served inert with the veil visible; there is no delay to wait out.
- **Small screens and touch.** No special behavior. Scrolling the page
  across the region still works.

## Keyboard

None of its own. While loading, `Tab` skips the region's content.

## Accessibility

- The content part has `aria-busy="true"` while loading. The root does
  not: the status text sits inside the root, and busy content is held back
  by some screen readers, so a busy root would silence its own message.
- The `label` is announced politely through the
  [announcer](../engines/announcer.md) when the veil appears, so a load
  shorter than the spinner delay announces nothing. The status part holds
  the same text for as long as loading lasts; it is plain text with no
  live-region role.
- When a load that showed its veil ends, `doneLabel` is announced the same
  way if it is given.
  Without it nothing is announced: the new content speaks for itself, but
  a user whose focus was elsewhere then gets no cue, which is what the
  prop is for.
- The spinner is decorative (`aria-hidden`), because the message is
  already announced.
- Inert content is hidden from assistive technology as well as from the
  keyboard, so a screen-reader user cannot act on stale content either.
- The root that receives parked focus needs a name to announce: pass
  `aria-label` or `aria-labelledby`. A name on a role-less `<div>` is not
  exposed, so a named root gets `role="group"`; an unnamed one stays a
  plain container. Development warning when focus is parked on an unnamed
  root.
- The dimmed content is not required to meet contrast minimums while
  inert; the spinner meets 3:1 against the veil.

## Forms

Controls inside an inert region cannot be changed, but they are still part
of their form and are still submitted, which is what a form being saved
needs. This is the `loading` row of the
[conventions' state table](../../conventions.md#disabled-readonly-and-loading)
applied to a region.

## Styling hooks

**Attributes on the root**: `data-ui="loading-overlay"`, `data-loading`
(from the moment loading starts), `data-veiled` (from the moment the veil
shows). On the content part: `aria-busy` while loading. On the veil:
`data-state` (`open` / `closed`), per the
[presence engine](../engines/presence.md), and `data-late` on one that came
after the page did, which is the one that fades in.

**Recipe** (`recipes.loadingOverlay`):

| Key             | Styles                                                       |
| --------------- | ------------------------------------------------------------ |
| `base`          | The positioning context                                      |
| `parts.content` | The dimming while loading, and its delay                     |
| `parts.veil`    | The cover: color, fade, the delay before it shows            |
| `parts.spinner` | Placement of the spinner within the visible part of the veil |
| `parts.status`  | The status text; visually hidden by default                  |

**Component tokens**: `--ui-loading-overlay-dim` (opacity of the content
while loading; default `0.5`).

## Configuration

- `defaults.LoadingOverlay` — default props.
- Labels: `labels.loadingOverlay.label` ("Loading"). `doneLabel` has no
  default.
- Icons: `spinner`, through `Spinner`.

## Usage sketches

```svelte
<LoadingOverlay loading={orders.reloading} label="Loading orders" aria-label="Orders">
  <OrderList items={orders.current} />
</LoadingOverlay>
```

```svelte
<!-- First load is a skeleton; later loads are the overlay -->
{#if !report}
  <Skeleton variant="text" lines={6} />
{:else}
  <LoadingOverlay loading={refreshing}>
    <Report data={report} />
  </LoadingOverlay>
{/if}
```

## Decisions

- **In core.** v0 had this veil inside the tables package only; tiles and
  forms need the same thing.
- **A wrapper, not an absolutely positioned sibling.** It has to make its
  content inert and manage focus, which a sibling cannot do reliably.
- **Inert at once, visible after a delay.** Blocking input immediately
  prevents double actions; delaying the veil avoids a flash on fast
  reloads.
- **Inert, not `disabled`.** Disabling controls would drop them from a
  submission and lose focus position; `inert` does neither to the data.
- **Focus is parked on the root and restored.** Leaving focus on an inert
  element sends it to the page body in every browser.
- **No message is shown, only announced.** A visible "Loading…" text over
  dimmed content adds noise; the spinner is the visual signal. A project
  that wants text can restyle the status part.
- **No `delay` prop.** The delay is the shared motion token, the same one
  buttons use.
- **`doneLabel` is a new prop** for the optional message when loading
  ends. It follows `label`: the same kind of text, for the other moment.
- **`label` is the announced status, as on
  [`Spinner`](./spinner.md)**, not the name of the region. The region is
  named by its own heading or by `aria-label`; the overlay must not
  rename the content it wraps.
- **`size` is the spinner's and defaults to `lg`**, not to density: the
  spinner stands alone in the middle of a region, not in a row of
  controls.
- **The delay is a timer, not a transition delay.** The announcement has to
  wait for the same moment as the veil, so one timer shows the veil, dims the
  content (`data-veiled`) and announces. (Correction made while building, D30:
  the recipe has no delay of its own.)
- **A load that is over before the delay says nothing at its end either**,
  `doneLabel` or not. Nothing was said to have started.
- **A modal inside stays usable because the region steps back for it.** The
  spec assumed a modal dialog is not made inert by an inert ancestor. That
  holds for the browser's own modal dialogs; the library's modals are its own,
  so the layers engine lifts the region's inertness while the topmost modal
  stands inside it. (D30)
- **The spinner is moved by script** to the middle of what the viewport and
  every clipping ancestor leave of the region, on scroll and on resize, while
  the veil shows. Before script, and where nothing of the region can be seen,
  it is in the middle of the region.
- **The root takes `tabindex="-1"` only while focus waits on it**, and gives
  it up when focus moves on. Not loading, it is a plain wrapper. Focus that is
  inside a modal opened from the region stays there.
- **The veil has no color of its own.** The content is dimmed by its opacity,
  and the veil carries the spinner. While it loads the content is its own
  stacking context, so nothing in it is painted over the veil.
- **One veil: an inner overlay shows none while one around it loads**, and
  shows its own again if it is still loading when the outer one has finished.

## Acceptance checklist

- [x] Not loading: no visual or layout difference from the bare content.
- [x] Loading: content cannot be pressed, focused or reached by a screen
      reader, from the first frame.
- [x] Veil, dimming and spinner appear only after `--ui-delay-spinner`; a
      shorter load shows nothing.
- [x] Content keeps its scroll position, state and size through a load.
- [x] The spinner is centered in the visible part of a region taller than
      the viewport.
- [x] Focus inside the region moves to the root when loading starts and
      returns when it ends; a removed element leaves focus on the root.
- [x] `aria-busy` is set on the content part only; the label is announced
      once per load through the announcer, and not for a load shorter than
      the spinner delay; the end is announced only with `doneLabel`.
- [ ] A named root is a `group` and is announced when focus is parked on
      it.
      It is a `group` with its name, which is tested. What a screen reader says
      of it is not verified here.
- [x] Controls inside are still submitted with their form.
- [x] Nested overlays show one veil.
- [x] A popup whose trigger is inside closes when loading starts; a modal
      opened from inside stays usable.
- [x] Reduced motion: no fade.
- [x] Server-rendered with `loading`: inert with the veil shown; hydrates
      without warnings.

## Open questions

| #   | Question                                                                       | Leaning                                                                                                  |
| --- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| LO1 | Should the end of a long load be announced ("Orders loaded")?                  | No by default. Add an optional `doneLabel` only if screen-reader testing shows the silence is confusing. |
| LO2 | Should the veil be replaceable by a snippet (a progress bar, a cancel button)? | Not in 1.0. A load that can be cancelled or measured is a different pattern.                             |
