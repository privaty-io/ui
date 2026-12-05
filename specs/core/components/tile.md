# Tile

Status: Built (2026-12-02) · Tier 1.0 · Phase 1 · v0: `Tile`, reworked

## Purpose

A surface: one pane of a page. It holds a table, a form, a chart, a list.
Tiles sit on a [`Canvas`](./canvas.md) with tight gutters between them.

A tile is a look and a named section, nothing more (D5). It cannot be
moved, resized, collapsed, closed, popped out or docked.

Use something else when:

| Need                                  | Use                                                 |
| ------------------------------------- | --------------------------------------------------- |
| The background tiles sit on           | `Canvas`.                                           |
| A grouping inside a tile's content    | `Tile variant="inset"`, or a `Divider`.             |
| A section the user can open and close | [`Collapsible`](./collapsible.md).                  |
| A surface above the page              | [`Dialog`](./dialog.md), [`Popover`](./popover.md). |

## Anatomy

| Part   | `data-ui`     | Element     | Notes                                                           |
| ------ | ------------- | ----------- | --------------------------------------------------------------- |
| Root   | `tile`        | `<section>` | The target element. Content is rendered directly inside it.     |
| Header | `tile-header` | —           | A [`TileHeader`](./tile-header.md). Only when `title` is given. |

There is no body wrapper: `children` are direct children of the root, so
layout utilities on `class` arrange them.

## API

### Types

```ts
type TileVariant = "surface" | "inset";
```

`TileVariant` is extendable through a `TileVariants` interface
([recipes](../foundations/recipes.md#typing-an-extension)). `HeadingLevel`
is the shared type from
[conventions §3](../../conventions.md#shared-types).

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLElement>`, minus `title` (redefined: ours is the
visible heading, not the HTML tooltip attribute).

| Prop           | Type                  | Default              | Notes                                                                                                                         |
| -------------- | --------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `title`        | `string \| Snippet`   | —                    | Visible heading. Renders a `TileHeader` as the first child and names the tile.                                                |
| `description`  | `string \| Snippet`   | —                    | Supporting text under the title. Needs `title`.                                                                               |
| `actions`      | `Snippet`             | —                    | Controls at the end of the header row. Needs `title`.                                                                         |
| `variant`      | `TileVariant`         | `"surface"`          | `surface`: a pane of the page. `inset`: a box that groups content inside a tile. See [The inset variant](#the-inset-variant). |
| `headingLevel` | `HeadingLevel`        | `2`; `3` for `inset` | Heading level of the title.                                                                                                   |
| `flush`        | `boolean`             | `false`              | Content runs edge to edge: the tile has no padding. See [Behavior](#behavior).                                                |
| `children`     | `Snippet`             | required             | The content.                                                                                                                  |
| `class`        | `ClassValue`          | —                    | Root.                                                                                                                         |
| `classes`      | parts: `header`       | —                    | `header` lands on the `TileHeader` root.                                                                                      |
| `ref`          | `HTMLElement \| null` | `null`               | Bindable.                                                                                                                     |

`title`, `description`, `actions` and `headingLevel` are passed to the
`TileHeader` unchanged. For a header that needs more than that, leave them
out and write a `TileHeader` as the first child.

### Snippets

| Snippet    | Argument | Notes                                 |
| ---------- | -------- | ------------------------------------- |
| `children` | —        | Required.                             |
| `actions`  | —        | Optional. Rendered in the header row. |

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Surface.** Background `--ui-surface`, a hairline border in
  `--ui-line`, radius `--ui-radius-surface`, no shadow.
- **Padding.** `--ui-tile-padding` on all sides. It follows
  [density](../foundations/density.md).
- **Flush.** With `flush` the tile has no padding, for content that
  manages its own inset: a table, a list, an image, a map. A `TileHeader`
  inside a flush tile keeps the tile padding on its own and is separated
  from the content by a hairline. Flush content is clipped to the tile's
  rounded corners.
- **State cues.** Two quiet signals, both on the border only; the
  background and the content never change.
  - _Focus within_: while keyboard focus is inside the tile, its border
    takes the `--ui-line-hover` step. It marks the section the keyboard is
    in; at most one tile on the page shows it.
  - _Hover_: the same step while the pointer is over the tile, but only if
    the tile contains something focusable. A tile of plain text or numbers
    does not react to the pointer.
- **Overflow.** A tile grows with its content. Scrolling is a layout
  decision made with `class` on the tile or on what is inside it.
- **Small screens.** No behavior of its own.
- **Named by its header.** A `TileHeader` inside a tile, whether rendered
  from `title` or written by hand, names the tile (see Accessibility).
  With `title` the name is in the server's markup. A header written by
  hand tells its tile about itself once it is in the page, so that tile
  is named from hydration on.

### The inset variant

`variant="inset"` is what other libraries call a card: a box that groups
content inside a tile. It replaces the separate `Card` component the
catalogue had planned ([card.md](./card.md)), and is built with the tile.

- Told apart from the tile around it by tone, not by a second hairline:
  the sunken surface, no border, the control radius and a tighter padding.
- No hover or focus-within cue. Those mark the pane the user is in;
  repeating them on every box inside it would make the cue meaningless.
- `flush` works as on a surface tile.

## Keyboard

None. A tile is not focusable and has no keys.

## Accessibility

- A `<section>`. With an accessible name it is exposed as a region
  landmark, so assistive technology can list and jump between a page's
  tiles; without one it is a plain container.
- An inset tile is not a landmark. With a title or `aria-label` it is a
  `role="group"` named by it; without one it is a plain container.
- The name is the `TileHeader`'s title, linked with `aria-labelledby`. A
  tile without a header takes `aria-label` or `aria-labelledby` through
  rest props.
- Name the tiles that are real sections of the page. A page of twenty
  small tiles should not be twenty landmarks: leave decorative or trivial
  ones unnamed.
- The title is a real heading at `headingLevel`, so the tiles also appear
  in the page's heading outline.
- The focus-within cue is supplementary. The focus ring on the focused
  element is the accessibility signal and is unaffected.
- The border stays visible in forced-colors mode.
- Development warning: `description` or `actions` without `title`.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="tile"`, `data-variant`, `data-flush`
(when `flush`).

**Recipe** (`recipes.tile`):

| Key                | Styles                                                         |
| ------------------ | -------------------------------------------------------------- |
| `base`             | Layout, padding and the flush rules                            |
| `variants.surface` | Surface, border, radius, the hover and focus-within cues       |
| `variants.inset`   | The sunken background, the control radius, the tighter padding |
| `parts.header`     | Additions to the header when it is inside a tile               |

The cues and the flush rules are selectors inside `base`
([recipes](../foundations/recipes.md#shape): states are not keys).

**Component tokens**: `--ui-tile-radius` (defaults to
`--ui-radius-surface`), `--ui-tile-inset-padding` (defaults to a step below
`--ui-tile-padding`).

Global tokens used: `--ui-surface`, `--ui-text`, `--ui-line`,
`--ui-line-hover`, `--ui-line-strong` (the flush header's hairline),
`--ui-tile-padding`.

## Configuration

- `defaults.Tile` — default props (`variant`, `headingLevel`, `flush`).
- Labels: none. Icons: none.

## Usage sketches

```svelte
<Tile title="Suppliers">
  <SupplierForm />
</Tile>

<!-- Title, actions and an edge-to-edge table -->
<Tile title="Orders" flush>
  {#snippet actions()}
    <IconButton icon={PlusIcon} label="New order" size="sm" onclick={create} />
  {/snippet}

  <OrdersTable />
</Tile>

<!-- No visible heading: named for assistive technology only -->
<Tile aria-label="Key figures" class="flex gap-6">
  <Stat … />
  <Stat … />
</Tile>

<!-- A custom header, written by hand -->
<Tile>
  <TileHeader title="Activity" description="Last 30 days">
    {#snippet actions()}<RangeSwitch />{/snippet}
  </TileHeader>
  <ActivityChart />
</Tile>
```

The `actions` snippet works both ways: inline as above, or defined once
and passed as `actions={orderActions}`.

## Decisions

- **`title` replaces v0's `label`.** v0's `label` was an invisible
  `aria-label`, and the visible name came from a separate `TileTitle`
  that was not connected to it. `title` is the visible heading and the
  accessible name at once (conventions: `title` names a surface). An
  invisible name is `aria-label`, as on any element.
- **`still` is dropped.** It switched the hover and focus-within cues off
  for decorative tiles, and it named the absence of a feature. The cues
  are now automatic: focus-within can only happen in a tile that holds
  something focusable, and the hover cue is limited to such tiles by the
  recipe. Nothing is left for a prop to decide.
- **`flush` is kept, as a boolean.** It names the feature it turns on.
  Removing padding is one utility on the root, but a flush tile also has
  to give its header an inset and a separating line and clip its content
  to the corners; that is more than `p-0` and belongs in the recipe.
- **No body wrapper.** Classes on the tile arrange its content directly,
  as in v0. A wrapper would force every layout through `classes`.
- **One border step for hover and focus-within.** Carried over from v0: a
  stronger focus step read as jarring, and equal values mean their
  precedence cannot matter.
- **States change the border only.** Carried over from v0: content never
  shifts appearance.
- **A card is a tile variant, not a component.** `variant="inset"` covers
  what `Card` was planned for, with the same title, header and flush
  handling, so there is one surface component to learn. The reasoning is in
  [card.md](./card.md).
- **No window management** (D5): no collapse, close, maximize, drag or
  resize props, now or as hidden options.

Corrections made while building (D30):

- **The inset variant is built in phase 1.** It is one entry in the tile's
  recipe; holding it back to tier 1.x would have meant a second pass over
  the same component.
- **A header written by hand names its tile from hydration on.** On the
  server a tile cannot know that one of its children will be a header.
  `title` has no such gap.

## Acceptance checklist

- [x] Renders a `<section>` with surface, hairline border, radius and
      padding from tokens, in light and dark.
- [x] `title` renders a `TileHeader` first and the tile is a region named
      by it; a hand-written `TileHeader` names the tile the same way.
- [x] Without a header or `aria-label`, the tile is not a landmark.
- [x] `flush`: no padding; the header keeps its inset and gets a hairline
      below; content is clipped to the rounded corners.
- [x] Focus inside the tile warms the border; moving focus to another tile
      moves the cue.
- [x] Hover warms the border only when the tile contains something
      focusable.
- [x] Neither cue moves or restyles the content.
- [x] Padding follows density.
- [x] Layout utilities on `class` arrange the children directly.
- [x] Rest props and attachments reach the `<section>`; `ref` is the
      `<section>`.
- [x] Border visible in forced-colors mode. (Read from computed styles with
      forced colors emulated in Chromium; not yet seen in the contrast
      themes of Windows.)
- [x] `variant="inset"` renders from `variants.inset`, in light and dark,
      and is distinguishable from the surface tile around it without
      relying on a border.
- [x] An inset tile with a title is a named group, not a landmark; its
      heading defaults to level 3; it shows no hover or focus-within cue.

## Open questions

| #   | Question                                                                                        | Leaning                                                                                           |
| --- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| TL1 | Is the automatic hover rule enough, or does a project need to switch the cues off for one tile? | Automatic is enough. A one-off is a border utility on `class`; add nothing until it is asked for. |
