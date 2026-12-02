# Card

Status: Decision confirmed 2026-12-01 (D22) · Tier 1.x ·
Built with `Tile` in phase 1 · v0: new · **Outcome: not a separate component**. This is a
decision record, not a component spec, so it does not follow the
14-section template.

This is a decision record, not a component spec. The catalogue listed
`Card` as "a grouping surface inside content; may end up a `Tile`
variant". It does: there is no `Card` component. A grouping surface inside
content is a [`Tile`](./tile.md) with `variant="inset"`.

## What a card was for

A bordered or tinted box that groups a few things inside a tile's content:
one address among several, a plan in a list of plans, a summary beside a
form.

## Why it is not its own component

- **It is the same thing as a tile, one level down.** A surface with
  padding and a radius, an optional title, description and actions, and
  optional edge-to-edge content. A `Card` would repeat `Tile`'s API
  (`title`, `description`, `actions`, `headingLevel`, `flush`) under a
  second name, and "tile or card?" would be a question on every page. One
  concept, one name ([conventions §1](../../conventions.md#1-principles)).
- **What differs is the look and the semantics, and both fit a variant.**
  A nested surface must be told apart from the tile it sits on, and it
  should not add a landmark per box. Neither needs a new component.
- **The header is already shared.** [`TileHeader`](./tile-header.md) would
  have had to be reused inside `Card` under a name that no longer fits.

## What to use

```svelte
<Tile title="Addresses">
  <div class="grid gap-3 sm:grid-cols-2">
    {#each addresses as address (address.id)}
      <Tile variant="inset" title={address.label}>
        <AddressLines {address} />
      </Tile>
    {/each}
  </div>
</Tile>
```

| Need                                 | Use                                                          |
| ------------------------------------ | ------------------------------------------------------------ |
| A box grouping content inside a tile | `Tile variant="inset"`                                       |
| A pane of the page                   | `Tile` (the default variant)                                 |
| Separation without a box             | [`Divider`](./divider.md), or spacing                        |
| A box with a tone and a message      | [`Alert`](./alert.md)                                        |
| A whole box that navigates somewhere | An inset tile whose title is a [`Link`](./link.md); see CRD2 |

## What `Tile` needs

These additions belong in [tile.md](./tile.md), which already notes that
its recipe has room for a `variants` axis.

| Addition               | Detail                                                                                                                                                                              |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant` prop         | `TileVariant = "surface" \| "inset"`, default `"surface"`. Extendable through a `TileVariants` interface ([recipes](../foundations/recipes.md#typing-an-extension)).                |
| Recipe keys            | `variants.surface` (today's look) and `variants.inset`.                                                                                                                             |
| Attribute              | `data-variant` on the root.                                                                                                                                                         |
| The inset look         | Background `--ui-sunken`, no border, radius `--ui-radius-control`, a tighter padding. Told apart from the tile around it by tone, not by a second hairline.                         |
| Semantics              | An inset tile is a `role="group"` named by its title, not a `<section>` region: twenty boxes must not be twenty landmarks. Without a title or `aria-label` it is a plain container. |
| `headingLevel` default | `3` for `inset` (it sits inside a tile whose title is level 2). `2` stays the default for `surface`.                                                                                |
| State cues             | None on an inset tile. The hover and focus-within border cues mark the pane the user is in; repeating them on every box inside it would make the cue meaningless.                   |
| `flush`                | Works as on a surface tile.                                                                                                                                                         |
| Component token        | `--ui-tile-inset-padding` (defaults to a step below `--ui-tile-padding`).                                                                                                           |

The catalogue keeps its `Card` row, pointing here and saying it is a `Tile`
variant, so the name can still be found. That row is this decision record
and not a component to build.

## What this does not cover

- **A pressable card** (the whole box is a button or link). A tile is not
  interactive, in either variant. See CRD2.
- **Media cards** (an image on top, text below). `flush` plus the
  project's own markup covers them; no dedicated parts are added.
- **Selectable cards** (pick one plan). That is a
  [`RadioGroup`](./radio-group.md) with an `option` snippet.

## Decisions

- **`Tile variant="inset"`, not `Card`.** See above.
- **`inset` names the role, not the paint.** The default look is a sunken
  wash, but a project may restyle it as an outline; `sunken` or `outline`
  as a variant name would then lie.
- **A group, not a region.** The variant changes the element's semantics
  as well as its skin. That is unusual for a `variant`, and justified here
  because the two always go together: a box inside a pane is never a page
  landmark.
- **No alias export.** Exporting `Card` as a second name for the same
  thing would bring back the "which one?" question. See CRD1.
- **No `Card` export, not even as an alias.** With the decision confirmed
  there is one name for the thing. `Tile`'s documentation mentions "card"
  so a search finds it. This settles what was open question CRD1.

## Acceptance checklist

Added to `Tile`'s checklist:

- [ ] `variant="inset"` renders the inset look from `variants.inset`, in
      light and dark, and is distinguishable from the surface tile around
      it without relying on a border.
- [ ] An inset tile with a title is a named group, not a landmark; its
      heading defaults to level 3.
- [ ] An inset tile shows no hover or focus-within cue.
- [ ] `flush`, `description` and `actions` work in both variants.
- [ ] A project-added tile variant renders and type-checks.

## Open questions

| #    | Question                         | Leaning                                                                                                                                                                                           |
| ---- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CRD2 | Does core need a pressable card? | Not as a component. Make the title a `Link` and let its hit area cover the box with a utility class; that keeps one link with one name per box. Revisit if several projects build the same thing. |
