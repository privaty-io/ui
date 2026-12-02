# TileHeader

Status: In review · Tier 1.0 · Phase 1 · v0: `TileTitle`, renamed and
extended

## Purpose

The title row of a [`Tile`](./tile.md): the section's name at the start,
optional supporting text under it, and room for actions at the end. The
same header on every tile is what makes a page of tiles read as one
system.

`Tile` renders one by itself when given a `title`. Write a `TileHeader`
directly when the header needs something `Tile`'s props do not pass
through: a title built from a snippet with a count next to it, per-part
classes, a different element order.

Use something else when:

| Need                                 | Use                                         |
| ------------------------------------ | ------------------------------------------- |
| The heading of a dialog or drawer    | Their own `title`; they bring their header. |
| A heading inside content             | A plain heading element.                    |
| A row of controls with no title      | `Toolbar` (1.x).                            |

## Anatomy

| Part        | `data-ui`                 | Element        | Notes                                    |
| ----------- | ------------------------- | -------------- | ---------------------------------------- |
| Root        | `tile-header`             | `<div>`        | The target element.                      |
| Title       | `tile-header.title`       | `<h1>`…`<h6>`  | Level from `headingLevel`.               |
| Description | `tile-header.description` | `<p>`          | Only when `description` is given.        |
| Actions     | `tile-header.actions`     | `<div>`        | Only when `actions` is given.            |

## API

### Types

None of its own. `HeadingLevel` (1 to 6) is the shared type from
[conventions §3](../../conventions.md#shared-types).

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLDivElement>`, minus `title` (redefined).

| Prop           | Type                     | Default  | Notes                                                         |
| -------------- | ------------------------ | -------- | ------------------------------------------------------------- |
| `title`        | `string \| Snippet`      | required | The tile's visible name.                                      |
| `description`  | `string \| Snippet`      | —        | Muted text under the title.                                   |
| `actions`      | `Snippet`                | —        | Controls at the end of the row.                               |
| `headingLevel` | `HeadingLevel`           | `2`      | Which heading element the title is.                           |
| `class`        | `ClassValue`             | —        | Root.                                                         |
| `classes`      | parts: `title`, `description`, `actions` | — |                                              |
| `ref`          | `HTMLDivElement \| null` | `null`   | Bindable.                                                     |

### Snippets

| Snippet   | Argument | Notes                                                    |
| --------- | -------- | -------------------------------------------------------- |
| `actions` | —        | Optional. Typically small ghost `IconButton`s or a `Badge`. |

`title` and `description` accept a snippet in place of a string
([conventions §5](../../conventions.md#text-or-snippet)).

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Layout.** One row: title (and description under it) at the start,
  actions at the end, vertically centered on the title line.
- **Long titles.** The title stays on one line and is cut off with an
  ellipsis. The actions never shrink or wrap away.
- **Spacing.** A gap separates the header from the content below it. In a
  [flush tile](./tile.md#behavior) the header carries the tile's padding
  itself and a hairline separates it from the content.
- **Height.** The row is as tall as a small control, whether or not it has
  actions, so headers with and without actions line up across tiles.
- **Naming the tile.** Inside a `Tile`, the header registers its title as
  the tile's accessible name. Outside a tile it is a heading row and
  nothing more.
- **Small screens.** No behavior of its own. Keep the actions few; a
  header with many belongs in a [`Menu`](./menu.md).

## Keyboard

None of its own. Controls placed in `actions` keep their own keys and
their place in the tab order.

## Accessibility

- The title is a heading at `headingLevel`. Choose the level that fits the
  page outline: tiles under a page `<h1>` are level 2, a tile nested in
  another tile's content is level 3.
- The title's id is derived from the header's id (`<id>-title`); the
  surrounding `Tile` points `aria-labelledby` at it.
- The description is ordinary text after the heading. It is not attached
  to the tile as an `aria-describedby`, which would be read on every entry
  into the region.
- Icon-only actions need names; [`IconButton`](./icon-button.md) requires
  one.
- Development warning: more than one `TileHeader` in the same tile.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="tile-header"`.

**Recipe** (`recipes.tileHeader`):

| Key                                                    | Styles                                         |
| ------------------------------------------------------ | ---------------------------------------------- |
| `base`                                                 | Row layout, minimum height, gap to the content |
| `parts.title`, `parts.description`, `parts.actions`    | The parts                                      |

What a header looks like inside a flush tile is part of
[`recipes.tile`](./tile.md#styling-hooks).

**Component tokens**: none.

Global tokens used: `--ui-text`, `--ui-muted` (description),
`--ui-font-size-sm`, `--ui-font-weight-medium`, `--ui-control-height-sm`,
`--ui-control-gap`.

## Configuration

- `defaults.TileHeader` — default props (`headingLevel`).
- Labels: none. Icons: none.

## Usage sketches

```svelte
<Tile>
  <TileHeader title="Activity" description="Last 30 days" />
  <ActivityChart />
</Tile>
```

```svelte
<!-- A title with a count, and actions; snippets inline -->
<Tile flush>
  <TileHeader>
    {#snippet title()}
      Open orders <Badge>{orders.length}</Badge>
    {/snippet}
    {#snippet actions()}
      <IconButton icon={PlusIcon} label="New order" size="sm" onclick={create} />
    {/snippet}
  </TileHeader>
  <OrdersTable {orders} />
</Tile>
```

```svelte
<!-- The same snippets passed as attributes -->
<TileHeader title={ordersTitle} actions={orderActions} />
```

## Decisions

- **Renamed from `TileTitle`** (D9). It holds a title, a description and
  actions; "title" now names the prop, not the component.
- **The header names its tile.** In v0 `TileTitle` and the tile's
  `label` were unrelated, so the visible and the accessible name could
  differ or the latter be missing.
- **`headingLevel` is a prop.** v0 always rendered an `<h2>`, which is
  wrong for a nested tile. It is the shared `headingLevel` from
  [conventions §3](../../conventions.md#text-and-content), with the shared
  `HeadingLevel` type; it is a number because heading levels are.
- **`description` added**, with the meaning it has everywhere else:
  supporting text under a title.
- **Rest props are forwarded.** v0's `TileTitle` dropped them.
- **Titles truncate.** A wrapping title changes the header's height and
  breaks the alignment of headers across a row of tiles.
- **No `children`.** The three named places cover the row. Anything else
  goes in the tile's content.

## Acceptance checklist

- [ ] Renders the title as a heading of the given level, `<h2>` by
      default.
- [ ] Inside a `Tile`, the tile becomes a region named by the title;
      outside a tile nothing breaks.
- [ ] `description` renders under the title in the muted color.
- [ ] `actions` sit at the end, vertically centered, and never shrink; a
      long title truncates with an ellipsis.
- [ ] Headers with and without actions have the same height.
- [ ] In a flush tile the header is inset by the tile padding and
      separated by a hairline.
- [ ] `title`, `description` and `actions` work as strings or snippets,
      inline and as attributes.
- [ ] Rest props and attachments reach the root; `ref` is the root.
- [ ] A second `TileHeader` in one tile warns in development.

## Open questions

| #   | Question                                                                                   | Leaning                                                                                 |
| --- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| TH1 | Should the full text of a truncated title be offered in a tooltip?                         | Yes, through `Truncate`, from phase 3 when it is built; the title uses it. Until then titles should be short. |
