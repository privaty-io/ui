# Positioning engine

Status: Approved · Tier 1.0 · Phase 3 · v0: exists (`anchorTo`,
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

interface AnchorToOptions extends AnchorPositionOptions {
  /** Forces one engine. For tests and debugging. */
  engine?: "native" | "script";
}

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
  when an on-screen keyboard is shown.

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

## Two engines, one behavior

- **Script**: measures and writes fixed viewport coordinates, updating on
  scroll, resize and size changes. This is the engine 1.0 ships in every
  browser, because it is the only one that can deliver the whole contract
  everywhere.
- **Native**: CSS anchor positioning. The compositor tracks the anchor, so
  there is no lag while scrolling. It can be switched on per browser once
  it meets the contract there. Today it cannot: the placement a browser
  actually applied after a fallback is not readable from script in any
  engine, and is exposed to CSS in one engine only, so `data-placement`,
  the available-size outputs and the keyboard-aware viewport cannot be
  reported.

Both must produce the same result for the same inputs, including `shift`,
`viewportPadding` and the reported `data-placement`. In v0 the native
engine skipped shifting and reported the requested placement instead of
the actual one. In v1 the native engine is used in a browser only where it
passes the same test suite as the script engine.

Both work for elements in the top layer.

## To verify when building

- Which browsers' anchor positioning can report the fallback actually
  applied, keep a viewport padding, and hide the element when the anchor
  is out of view. Any gap sends that browser to the script engine.
- Anchoring to an element inside a shadow root or an iframe: out of scope
  unless it comes for free.
- Visual viewport handling with an on-screen keyboard on iOS and Android.
- Transforms on ancestors of a fixed-position floating element (not an
  issue in the top layer; relevant to direct use of `anchorTo`).

## Changes from v0

| v0                                                                 | v1                                                                                                      |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `padding`                                                          | `viewportPadding`, default `8`                                                                          |
| `engine: "js"`                                                     | `engine: "script"`                                                                                      |
| `AnchorRect` with required size                                    | Size optional; a point is a valid anchor                                                                |
| Anchor is an element only                                          | An element or an `AnchorRect`                                                                           |
| Native engine: no shift, requested placement reported              | Same behavior from both engines                                                                         |
| —                                                                  | `matchAnchorWidth`, published sizes, hiding when the anchor is out of view                              |
| `AnchorSize`, `AnchorPosition`, `ComputeAnchorPositionInput` types | Inlined in the signatures above; `AnchorRect`, `AnchorPositionOptions`, `AnchorToOptions` stay exported |

## Decisions

- **Hand-built, no positioning library.** Carried over from v0: the needs
  are small and the native feature covers most of them.
- **Same behavior from both engines** is a requirement, not a goal. A
  popup that shifts in one browser and clips in another is a bug users
  see.
- **Hidden, not closed, when the anchor scrolls away.** Closing would lose
  a half-filled popover form.
- **`AnchorRect` anchors** make context menus and popovers at a pointer
  position possible.
- **No arrow support in 1.0** (see [`Popover`](../components/popover.md)).

## Acceptance checklist

- [ ] All twelve placements position correctly, in both engines.
- [ ] Flip happens only when the opposite side has more room; alignment is
      kept.
- [ ] Shift keeps `viewportPadding`; an oversized element keeps its
      leading edge visible.
- [ ] `matchAnchorWidth` sets a minimum width equal to the anchor's.
- [ ] Follows the anchor on page scroll, nested scroll, resize, and size
      changes of either element.
- [ ] Hidden while the anchor is out of view; shown when it returns.
- [ ] `data-placement` is the placement actually used, in both engines.
- [ ] The published custom properties are correct after a flip.
- [ ] Works for top-layer elements, with an element anchor and with an
      `AnchorRect`.
- [ ] `computeAnchorPosition` is covered by unit tests with no DOM.
- [ ] Stays clear of the on-screen keyboard.

## Open questions

| #   | Question                                                                                             | Leaning                                                                    |
| --- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| PO1 | Should flipping also try the perpendicular sides (a `right` popup that fits neither left nor right)? | Not in 1.0. Opposite-side flipping covers the components in the catalogue. |
