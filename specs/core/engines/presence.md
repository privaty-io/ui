# Presence engine

Status: Built (2026-12-03) · Tier 1.0 · Phase 3 · v0: new

Internal. Keeps content in the DOM for exactly as long as it is visible,
including the time its exit transition takes, and gives recipes the hooks
to animate entering and leaving. It implements the Mounting and Motion
parts of the
[overlay contract](../../conventions.md#10-the-overlay-contract), and is
also used by non-overlay content that appears and disappears
(`Collapsible`, `Accordion`, `Toast`, `Alert` dismissal).

## Lifecycle

| Step | State   | DOM                                                                                  |
| ---- | ------- | ------------------------------------------------------------------------------------ |
| 1    | Closed  | Content absent (or hidden and inert with `keepMounted`).                             |
| 2    | Opening | Content mounted with `data-state="open"`; the enter transition runs.                 |
| 3    | Open    | At rest.                                                                             |
| 4    | Closing | `data-state="closed"`; the exit transition runs; content is still mounted but inert. |
| 5    | Closed  | Content removed when the exit transition ends.                                       |

- `open` (the bindable prop) changes at the start of steps 2 and 4. It is
  never delayed by a transition.
- Content is not interactive while closing: it cannot be focused or
  pressed, and is hidden from assistive technology from the moment closing
  starts.
- **Interruptions.** Reopening during the exit, or closing during the
  enter, reverses from the current visual state. Content is not remounted
  and its inner state is kept.
- **Focus returns when a modal has really gone.** While a modal surface
  plays its exit, the page behind it can still be inert, and focusing an
  inert element does nothing. So for modal layers focus returns to the
  trigger when the surface has left the top layer, and keys pressed during
  the exit are ignored. For non-modal layers focus returns at once.
- **No transition, no wait.** If the recipe defines no exit transition, or
  reduced motion is requested, content is removed immediately. The engine
  never waits on a timer guess.

## Hooks for recipes

| Hook                                      | Meaning                                                                                                                                                                                                                                                                                    |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `data-state="open"` / `"closed"`          | On the surface, for the whole lifecycle above.                                                                                                                                                                                                                                             |
| Starting style                            | The style content has in the instant it is mounted, so the enter transition has something to start from. It applies only under an attribute the engine sets for openings that happen in the browser; content that is already open in server-rendered markup must not animate on page load. |
| `data-placement`, `--ui-transform-origin` | From [positioning](positioning.md), so a popup grows from its anchor.                                                                                                                                                                                                                      |
| `--ui-content-height`                     | The natural height of collapsing content, so height can be transitioned between zero and a real number.                                                                                                                                                                                    |
| `--ui-drag-offset`                        | From [gestures](gestures.md), so a dragged sheet and its exit transition share one transform.                                                                                                                                                                                              |

All motion is written in recipes with motion tokens. Components contain no
durations or easings.

## Default motion

| Surface            | Enter                                                | Exit              |
| ------------------ | ---------------------------------------------------- | ----------------- |
| Popups, menus      | Fade in and move a few pixels from the anchor's side | Fade out          |
| Tooltips           | Fade in                                              | Fade out          |
| Dialogs            | Fade and scale up slightly                           | Fade out          |
| Drawers            | Slide in from their side                             | Slide out         |
| Sheets             | Slide up from the bottom edge                        | Slide down        |
| Backdrops          | Fade in                                              | Fade out          |
| Toasts             | Slide in from the region's edge                      | Fade and collapse |
| Collapsing content | Height from zero                                     | Height to zero    |

Enter uses `--ui-ease-out`, exit `--ui-ease-in`; durations are
`--ui-duration-normal` for popups and `--ui-duration-slow` for large
surfaces ([tokens](../foundations/tokens.md#motion)).

## Reduced motion

With a reduced-motion preference, nothing moves or scales. Surfaces appear
and disappear at once, or with a short opacity change. Height collapses
happen instantly.

## Server rendering

- Overlays are closed on the server, so presence renders nothing for them.
- Non-overlay content that starts open (`Collapsible` with `open`) is
  rendered open on the server with no enter transition on hydration.

## To verify when building

- Native entry and exit transitions for elements entering and leaving the
  top layer (starting styles, transitioning discrete properties) in each
  supported browser. Where missing, the engine sequences the same states
  from script.
- That transition-end detection is reliable when a transition is
  interrupted or the element is hidden, with a fallback that cannot leave
  content stuck in the DOM.
- Transitioning height to and from the content's natural size natively,
  versus measuring.

## Decisions

- **Mounted only while visible.** Closed overlays cost nothing and leave
  no hidden focusable elements. v0 kept popover and modal content mounted.
- **State changes are immediate; only pixels are delayed.** A consumer who
  sets `open = false` sees `false` at once.
- **CSS owns the motion.** A project can change or remove any transition
  through recipes and tokens, with no script option to learn.
- **Reversible transitions.** Fast toggling must not flicker or remount.
- **The end of the way out is asked for, not listened for.** When the state
  turns to closed, the engine takes the element's running animations
  (`getAnimations` with its subtree) and waits for them to finish or be
  cancelled. A transition that is interrupted, or that never starts because
  nothing changes, cannot leave content in the page, which a `transitionend`
  listener can. An animation that never ends (a spinner inside) is not waited
  for.
- **The way in is a starting style**, which all three engines apply to an
  element entering the top layer. Nothing is sequenced from script.
- **Content that closes before it has arrived** leaves in the time it took to
  come that far, and at once where nothing has been painted yet.
- **An overlay stays in the top layer for its way out** and is taken out of it
  when it leaves the page.

## Acceptance checklist

- [x] Content is absent while closed and present for the whole exit
      transition.
- [x] Content is inert and hidden from assistive technology while closing.
- [x] `open` changes immediately at the start of opening and closing.
- [x] Reopening mid-exit reverses smoothly and keeps inner state.
- [x] With no exit transition defined, content is removed at once.
- [x] Reduced motion: no movement anywhere.
      The durations are zero then, so nothing is in transition: checked for
      every overlay, the veil of `LoadingOverlay` and the way out of `Alert`, in
      all three engines.
- [x] `keepMounted` content keeps its state between openings and is not
      reachable while closed.
- [x] No content is ever left stuck after rapid toggling (stress test).
- [x] A `Collapsible` open on the server hydrates without animating. (Checked
      against the playground in the three browsers: a section that is open as
      the page loads runs no animation as it hydrates, and is held to no
      height.)

## Open questions

None.
