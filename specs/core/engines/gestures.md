# Gestures engine

Status: Approved · Tier 1.0 · Phase 3 · v0: partly (`TileSplit`'s drag)

Internal. Dragging and swiping with a pointer, for the few components that
need it: sheets and drawers (swipe to dismiss), toasts (swipe away),
sliders (drag a thumb) and split panes (drag a divider). One
implementation, so they all feel the same and all handle the same edge
cases.

## Rules for every gesture

- **One gesture model for mouse, touch and pen.** The thresholds, results
  and cancellation rules are the same for all three. Touch may need its
  own event path underneath: a browser ends the pointer stream as soon as
  it starts scrolling, which is exactly the moment a swipe on scrollable
  content has to be judged.
- **Every gesture has a non-gesture equivalent** provided by the component:
  a close button, arrow keys, a text field
  ([conventions §11](../../conventions.md#11-responsive-and-touch)).
- **A gesture starts after a small movement threshold**, so a tap or click
  on the same element still works as a press.
- **Axis lock.** Once a drag is recognized as horizontal or vertical it
  stays that; the other axis is left to the browser (scrolling).
- **The pointer is captured** for the duration, so the gesture continues
  when the pointer leaves the element or the window.
- **Cancellation.** `Escape`, a lost pointer (system gesture, incoming
  call) or a second touch cancels the gesture and returns the element to
  where it started.
- **No text selection and no native drag** start during a gesture.
- **Nothing happens on the server**; gestures attach after hydration.
- **Reduced motion** does not disable gestures. It removes the settle
  animation after release.

## Swipe to dismiss

Used by `Sheet`, sheet-presented popups, `Drawer` and `Toast`.

- **Direction** is toward the edge the surface came from: down for a
  sheet, toward its side for a drawer, toward the region's edge for a
  toast.
- **Following the finger.** The surface moves with the pointer, one to
  one, published as `--ui-drag-offset`. Dragging against the dismiss
  direction is resisted and moves it only slightly.
- **Release** dismisses when the surface was dragged past a share of its
  own size (a third), or was moving faster than a flick threshold in the
  dismiss direction. Otherwise it settles back.
- **Dismissing** closes through the normal path with reason `swipe`, so a
  refused close (a function binding) settles the surface back.
- **Scrollable content.** A swipe that starts on scrolled content scrolls
  it. The dismiss gesture takes over only when the content is already at
  its start, or when the drag starts on the handle or heading.
- **The backdrop** fades in proportion to the drag.
- A tap on a drag handle closes the surface. The handle is a pointer
  affordance only: it is not a tab stop and is hidden from assistive
  technology, because the close button next to it is the keyboard and
  screen-reader way out.

## Drag a value

Used by `Slider`, `RangeSlider` and `SplitPane`.

- The value follows the pointer continuously and is written to the bound
  prop as it moves; `onvaluechange` fires for each change and
  `onvaluecommit` once on release.
- Pressing the track (not the thumb) moves the nearest thumb there and
  continues as a drag.
- Values are clamped to the allowed range and snapped to the step.
- Cancelling restores the value from before the gesture, and fires
  `onvaluechange` for that restore but no commit.
- Page scrolling in the cross direction stays available on touch.

## Long press

Used by `ContextMenu` on coarse pointers.

- Fires after the pointer has been held still for about half a second.
- Movement beyond the threshold, or release, cancels it.
- The platform's own long-press menu and text selection are suppressed on
  the element that has a context menu.

## To verify when building

- Touch-action settings that let the dismiss gesture and inner scrolling
  coexist on iOS Safari and Android Chrome, including rubber-band
  scrolling at the top of a sheet.
  A `touch-action` stops at the nearest scroller, so it does not keep a
  finger on a sheet's body from moving the page. The
  [layers engine](layers.md#modal-behavior) refuses such a drag instead.
- That the system back-swipe on iOS and Android is not blocked by drawers
  on the left edge.
- Flick thresholds tuned on real devices; they are constants in the
  engine, not tokens.

## Decisions

- **One engine.** v0 had drag code inside `TileSplit` only. Sheets need
  the same pointer capture, cancellation and threshold handling.
- **Gestures are an enhancement, never the only way** — which is also why
  the sheet always has a close button
  ([`Popover`](../components/popover.md) open question P1).
- **A refused close settles back.** The swipe goes through the same `open`
  binding as every other dismissal.
- **Thresholds are not themeable.** They are mechanics.
- **Built so far: swipe to dismiss.** Dragging a value and the long press are
  built with the first component that needs each. The engine stays `Approved`
  until then. (D30)
- **A finger goes through touch events, a mouse and a pen through pointer
  events.** The first move of a finger is the last moment the browser can be
  told not to scroll, and only a touch event can tell it. The model above them
  is one: the same thresholds and the same ways to cancel.
- **A mouse or a pen starts a swipe on a grip only**, which is a sheet's
  handle and heading (`data-swipe-grip`). Anywhere else a drag with a mouse
  selects text, and has to. A finger starts one anywhere that does not scroll
  its way. A drawer has no grip, so a drawer is swiped by a finger and closed
  by a mouse with its button.
- **The pointer is captured once the drag is known to be one**, and followed
  on the window as well: a press that turns out to be a click is never
  captured.
- **`Escape` during a drag cancels the drag and nothing else.** The layer
  under the finger stays open; a second `Escape` closes it.
- **The click that ends a drag is swallowed.** Without that, letting go over
  the handle after a short drag would close the sheet the drag had just
  declined to close.
- **The backdrop gets `--ui-drag-progress`**, from 0 to 1, and `data-
  dragging`, as the surface gets `--ui-drag-offset`. The recipes move and fade
  by them and switch their transitions off while dragged.
- **The numbers**: a drag starts after 6 px (a finger is judged at its first
  move), dismisses past a third of the surface or at 0.5 px per millisecond
  over the last 100 ms, and gives at most 16 px against its direction. They
  are not tuned on phones yet.

## Acceptance checklist

- [x] A tap on a draggable element still activates it.
- [x] Swipe to dismiss: follows the finger, dismisses past the distance or
      speed threshold, settles back otherwise, reports `swipe`.
- [x] A refused close settles the surface back.
- [x] Swiping scrolled content scrolls it; the dismiss gesture starts only
      at the content's start or on the handle.
      With events made by the tests in all three engines, and with a real
      finger's events in Chromium against the playground.
- [x] `Escape` and pointer cancellation restore the starting state.
- [ ] Slider drag: continuous change callbacks, one commit on release,
      clamped and stepped values.
      Dragging a value is built with `Slider`, in a later phase.
- [ ] Long press opens a context menu on touch and suppresses the
      platform menu.
      Built with `ContextMenu`, in a later phase.
- [ ] Mouse, touch and pen all work, in all three engines and on iOS.
      A real mouse in all three engines, and a real finger in Chromium.
      Firefox and WebKit get a finger's events from the tests only. In the iOS
      Simulator (an iPhone 17 on iOS 26.5, Safari, a real touch) on 2026-12-05
      a finger drags on every modal and scrolls a dialog; a swipe that
      dismisses is not made there. A pen is not verified.
- [x] Gestures work with reduced motion, without the settle animation.

## Open questions

None.
