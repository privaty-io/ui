# Canvas

Status: Built (2026-12-02) · Tier 1.0 · Phase 1 · v0: `TileCanvas`, renamed

## Purpose

The background a tiled page sits on. It paints the canvas color and sets
the tight gutters between [`Tile`](./tile.md)s, so the canvas shows through
the gaps and the tiles read as separate surfaces. That is the whole tiling
look (D5): a color, a gap and a padding.

Use something else when:

| Need                                         | Use                                            |
| -------------------------------------------- | ---------------------------------------------- |
| A surface that holds content                 | `Tile`.                                        |
| A page shell with header, sidebar and footer | `@privaty/ui-layouts`, which is built on this. |
| Panes the user can resize                    | `SplitPane` (later).                           |

## Anatomy

| Part | `data-ui` | Element | Notes               |
| ---- | --------- | ------- | ------------------- |
| Root | `canvas`  | `<div>` | The target element. |

## API

### Types

None.

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLDivElement>`.

| Prop       | Type                     | Default  | Notes                                     |
| ---------- | ------------------------ | -------- | ----------------------------------------- |
| `children` | `Snippet`                | required | The tiles.                                |
| `class`    | `ClassValue`             | —        | Root. This is where the arrangement goes. |
| `ref`      | `HTMLDivElement \| null` | `null`   | Bindable.                                 |

### Snippets

Only `children`.

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Color.** The background is `--ui-canvas`.
- **Gutters.** The gap between children and the padding around them are
  both `--ui-gutter`, so the canvas frames the tiles with the same width
  that separates them.
- **Arrangement is the consumer's.** A canvas is a grid by default, so
  tiles stack in one column with gutters before any class is added.
  Columns, rows, areas, or a switch to flex come from utilities on `class`.
- **Shrinks inside a parent.** It may get smaller than its content in both
  directions, so a canvas placed in a flex or grid cell bounded by leftover
  space lets its tiles scroll instead of pushing the page wider. Carried
  over from v0.
- **Nesting.** A canvas inside a tile starts a new tiled area with the same
  rules.
- **Small screens.** No behavior of its own. The arrangement classes
  decide what happens when the container is narrow.
- It never moves, resizes, reorders or hides its tiles.

## Keyboard

None. It is not interactive.

## Accessibility

- A plain `<div>` with no role. Landmarks (`main`, `nav`) are the page's
  or the layout package's to add, by wrapping or through rest props.
- The canvas and a tile surface are one shade apart; that difference is
  decoration, not information, so no contrast minimum applies to it. The
  tile's border carries the separation in forced-colors mode.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="canvas"`.

**Recipe** (`recipes.canvas`):

| Key    | Styles                                     |
| ------ | ------------------------------------------ |
| `base` | Background, gap, padding, the default grid |

**Component tokens**: `--ui-canvas-padding` (the frame around the tiles;
defaults to `--ui-gutter`).

Global tokens used: `--ui-canvas`, `--ui-gutter`.

## Configuration

- No `defaults` entry: a canvas has no prop to default.
- Labels: none. Icons: none.

## Usage sketches

```svelte
<Canvas class="h-full grid-cols-[14rem_1fr] grid-rows-[auto_1fr]">
  <Tile class="col-span-2" title="Suppliers">…</Tile>
  <Tile aria-label="Filters">…</Tile>
  <Tile title="Results" flush>…</Tile>
</Canvas>
```

```svelte
<!-- Tiles in a row that wraps -->
<Canvas class="flex flex-wrap">
  {#each stats as stat (stat.id)}
    <Tile class="min-w-48 flex-1">…</Tile>
  {/each}
</Canvas>
```

## Decisions

- **Renamed from `TileCanvas`** (D9). It is not a tile.
- **A look, not a layout system** (D5). No areas, no templates, no
  responsive presets: Tailwind's grid utilities already do that, and the
  conventions rule out props that duplicate one utility.
- **A grid by default.** v0 set only gap and padding, which did nothing
  until the consumer added a display class. One column is the safest
  starting point and any display utility on `class` replaces it.
- **Gutter and frame share a token**, with a component token to split them
  when a page wants its canvas flush with the viewport.
- **No element choice.** It stays a `<div>`; a landmark is one wrapper or
  one `role` away.

Corrections made while building (D30):

- **No `defaults.Canvas`.** An entry with nothing in it was listed for
  uniformity. `UiDefaults` has an entry only for a component with a prop to
  default, so `defaults.Canvas` is a type error and not a silent no-op.

## Acceptance checklist

- [x] Renders a `<div>` with the canvas background, `--ui-gutter` gap and
      padding.
- [x] With no classes, children stack with gutters.
- [x] Grid and flex utilities on `class` take over the arrangement.
- [x] Inside a bounded flex or grid cell, an overflowing tile scrolls and
      the canvas does not grow.
- [x] Overriding `--ui-gutter` on an ancestor changes both gap and frame;
      `--ui-canvas-padding` changes the frame alone.
- [x] Light and dark; the canvas and tiles differ by one shade in both.
- [x] Rest props and attachments reach the root; `ref` is the root.

## Open questions

| #   | Question                                                                                                    | Leaning                                                                                     |
| --- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| CV1 | Should `theme.css` also paint the document body with `--ui-canvas`, so the area outside a `Canvas` matches? | Yes, as a low-specificity default on the root element. `Canvas` then only adds the gutters. |
