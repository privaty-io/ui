# Positioning engine

Status: Built (2026-12-03) · Tier 1.0 · Phase 3 · v0: exists (`anchorTo`,
`computeAnchorPosition`); extended

Public. Places a floating element next to an anchor and keeps it there.
Every anchored overlay uses it with the props from the
[overlay contract](../../conventions.md#10-the-overlay-contract); projects
can use it directly for their own floating content.

## API

| Export                  | Kind               | What it does                                                                     |
| ----------------------- | ------------------ | -------------------------------------------------------------------------------- |
| `anchorTo`              | attachment factory | Keeps the element it is attached to positioned against an anchor.                |
| `computeAnchorPosition` | function           | The pure geometry: measurements in, coordinates and final placement out. No DOM. |

```ts
interface AnchorRect {
  x: number;
  y: number;
  width?: number; // default 0: a point
  height?: number; // default 0
}

interface AnchorPositionOptions {
  placement?: Placement; // default "bottom"
  offset?: number; // px; default 0
  flip?: boolean; // default true
  shift?: boolean; // default true
  viewportPadding?: number; // px; default 8
  matchAnchorWidth?: boolean; // default false
}

// `anchorTo` takes the same, with an offset that may be a function. It is asked once,
// when the element is first shown.
interface AnchorToOptions extends Omit<AnchorPositionOptions, "offset"> {
  offset?: number | (() => number);
}

type AnchorToOptions = AnchorPositionOptions;

function anchorTo(
  anchor: Element | AnchorRect | null | undefined,
  options?: AnchorToOptions,
): Attachment<HTMLElement>;

function computeAnchorPosition(
  input: AnchorPositionOptions & {
    anchor: Required<AnchorRect>;
    floating: { width: number; height: number };
    viewport: { width: number; height: number };
  },
): { x: number; y: number; placement: Placement };
```

`Side`, `Alignment` and `Placement` are the shared types from
[conventions §3](../../conventions.md#shared-types).

## Behavior

### Placement

- A bare side centers the floating element on the anchor's cross axis.
  `-start` aligns the leading edges, `-end` the trailing edges. Alignment
  is physical in v1 (left-to-right).
- `offset` is the gap between anchor and floating element.
- `matchAnchorWidth` makes the floating element at least as wide as the
  anchor. It may grow wider up to its own maximum width.

### Staying on screen

- **Flip.** When the floating element does not fit on the preferred side
  and the opposite side has more room, it moves to the opposite side,
  keeping its alignment. It never flips to a side with less room.
- **Shift.** It slides along the cross axis to stay inside the viewport,
  keeping `viewportPadding` from the edges. An element larger than the
  viewport keeps its leading edge visible.
- **Available room** is published as `--ui-available-width` and
  `--ui-available-height`, so the element's recipe can cap its size and
  scroll inside instead of running off screen.
- The engine also publishes the height of the visual viewport as
  `--ui-visual-viewport-height` on the root, updated from script, because
  an on-screen keyboard resizes only the visual viewport and CSS viewport
  units do not follow it. Sheets and dialogs size against it.
- The viewport is the visual viewport without scrollbars, and it shrinks
  when an on-screen keyboard is shown. It is taken in the coordinates the
  browser counts places in, and the result is turned into the `left` and
  `top` of a fixed element, which WebKit counts from somewhere else once the
  page is panned or pinched (`visibleFrame` in `presentation/`).

### Tracking

- The position follows the anchor through scrolling of any ancestor,
  window resizes, and size changes of either element.
- While the anchor is scrolled out of view, the floating element is
  hidden (not closed), and shown again when the anchor returns.
- An element that is hidden when attached (a closed popover) positions
  itself the moment it is shown.
- A `null` anchor does nothing. An `AnchorRect` anchor is static:
  re-create the attachment with a new rect to move it.

### What it reports

On the floating element:

| Output                                          | Meaning                                                       |
| ----------------------------------------------- | ------------------------------------------------------------- |
| `data-placement`                                | The placement in use, after any flip.                         |
| `--ui-anchor-width`, `--ui-anchor-height`       | The anchor's size.                                            |
| `--ui-available-width`, `--ui-available-height` | Room on the chosen side.                                      |
| `--ui-transform-origin`                         | The point facing the anchor, for scale and slide transitions. |

## One engine

1.0 positions from script in every browser: it measures, and writes fixed
viewport coordinates, again on every scroll, resize and change of size. It
works for elements in the top layer.

CSS anchor positioning is not used. The placement a browser applied after
a fallback is not readable from script in any engine, and is exposed to
CSS in one engine only, so `data-placement`, the available sizes and the
keyboard-aware viewport cannot be reported from it. See
[Decisions](#decisions).

## To verify when building

- Anchoring to an element inside a shadow root or an iframe: out of scope
  unless it comes for free.
- Visual viewport handling with an on-screen keyboard on iOS and Android.
- Transforms on ancestors of a fixed-position floating element (not an
  issue in the top layer; relevant to direct use of `anchorTo`).

## Changes from v0

| v0                                                                 | v1                                                                                                      |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `padding`                                                          | `viewportPadding`, default `8`                                                                          |
| `engine: "js"`                                                     | No `engine` option: there is one engine                                                                 |
| `AnchorRect` with required size                                    | Size optional; a point is a valid anchor                                                                |
| Anchor is an element only                                          | An element or an `AnchorRect`                                                                           |
| Native engine: no shift, requested placement reported              | No native engine                                                                                        |
| —                                                                  | `matchAnchorWidth`, published sizes, hiding when the anchor is out of view                              |
| `AnchorSize`, `AnchorPosition`, `ComputeAnchorPositionInput` types | Inlined in the signatures above; `AnchorRect`, `AnchorPositionOptions`, `AnchorToOptions` stay exported |

## Decisions

- **Hand-built, no positioning library.** Carried over from v0: the needs
  are small and they are covered by one small module of pure geometry.
- **Hidden, not closed, when the anchor scrolls away.** Closing would lose
  a half-filled popover form.
- **`AnchorRect` anchors** make context menus and popovers at a pointer
  position possible.
- **No arrow support in 1.0** (see [`Popover`](../components/popover.md)).
- **No native engine in 1.0, and no `engine` option.** Found while building:
  the spec asked for a native engine that is used only where it passes the
  script engine's tests, and said in the same breath that no browser can. That
  would be code which runs nowhere and which no test exercises. It is left
  out, with the option that chose between the two. When a browser can report
  the placement it applied, a native engine can come back behind the same API
  and the same tests.
- **Flipping goes by the element's natural size.** The element is measured
  with the whole viewport as its room first. A size that was already capped to
  the room on one side would always fit there, and the element would never
  flip back.
- **Coordinates are whole pixels.** A fraction blurs text in some browsers.
- **The viewport is the visual viewport**, so it has no scrollbars in it and
  an on-screen keyboard makes it smaller.
- **A place is counted from where the browser counts it.** WebKit reports an
  element's place from the visual viewport once the page is panned or
  pinched, and positions a fixed element from the layout viewport like the
  others. The engine took the visual viewport's offset as part of every
  place, which there put an element that offset away from its anchor.
  (Correction made while building, D30. Read off an iPhone.)
- **A rectangle does not move.** `anchorTo` with an `AnchorRect` positions
  once and on resize; a new rectangle is a new attachment.
- **While focus is inside it, the element is not hidden** when its anchor
  leaves the view: it stays at the nearest edge of the viewport, so that what
  the user is typing into does not vanish.

Corrections made while building phase 4 (D30):

- **An offset that comes from a token is measured once the element is
  shown.** `lengthAt` measures a length where an element stands, and a
  popover that is closed is not rendered, so the token measured as zero:
  `Popover` stood against its trigger whenever it was given no `offset`.
  `anchorTo` takes the offset as a function too, and asks it when the
  element is first placed.
- **The element is not observed while it is placed.** Placing changes its
  size: the room it has, and its least width beside a wider anchor. A size
  that changes while sizes are being reported is what a browser calls a
  loop, and WebKit reported the error on every opening of a list as wide as
  its box. The element is observed again a frame later.
- **What scrolls inside the element does not place it again.** Only what
  scrolls around it can move its anchor.
- **What is scrolled inside the element stays where it is while the element
  is placed.** To learn the size the element would like, it is given all
  the room for a moment. A list inside it that is scrolled to its end is
  then taller than its content needs, and Firefox and WebKit pull its
  scroll position back with it: a long `Menu` opened on its last item
  showed its first ones, and so did the list of a `Select` whenever it was
  placed again. The scroll positions are read before the measuring and
  written back after it, and only where the room had been limited before.
  (Found with `Menu`.)

## Acceptance checklist

- [x] All twelve placements position correctly.
      All twelve in the unit tests, four in the
      browsers.
- [x] Flip happens only when the opposite side has more room; alignment is
      kept.
- [x] Shift keeps `viewportPadding`; an oversized element keeps its
      leading edge visible.
- [x] `matchAnchorWidth` sets a minimum width equal to the anchor's.
- [x] Follows the anchor on page scroll, nested scroll, resize, and size
      changes of either element.
      Tested with a nested scroll and with size changes of the anchor. Page
      scroll and window resize reach the same listener and have no test of their
      own.
- [x] Hidden while the anchor is out of view; shown when it returns.
- [x] `data-placement` is the placement actually used.
- [x] The published custom properties are correct after a flip.
- [x] Works for top-layer elements, with an element anchor and with an
      `AnchorRect`.
- [x] `computeAnchorPosition` is covered by unit tests with no DOM.
- [ ] Stays clear of the on-screen keyboard.
      Tested against a faked visual viewport, in both ways browsers count
      places. Not verified on a phone.

## Open questions

| #   | Question                                                                                             | Leaning                                                                    |
| --- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| PO1 | Should flipping also try the perpendicular sides (a `right` popup that fits neither left nor right)? | Not in 1.0. Opposite-side flipping covers the components in the catalogue. |
