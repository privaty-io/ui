# Footer

Status: Built (2026-12-08) · Tier 1.0 · Phase L1 · v0: `Footer`, reworked

## Purpose

A quiet bar of fine print at the bottom of an application or a section:
a copyright line, a version, keyboard hints, a status readout. It is a
core [`Tile`](../../core/components/tile.md) laid out as a row, and it is
the page's content info landmark.

Use something else when:

| Need                                             | Use                           |
| ------------------------------------------------ | ----------------------------- |
| The bar at the top                               | [`Header`](header.md)         |
| The action row at the bottom of a dialog or form | That component's own `footer` |
| A message that needs attention                   | Core `Alert` or `Toast`       |

## Anatomy

| Part     | `data-ui`         | Element     | Notes                                                  |
| -------- | ----------------- | ----------- | ------------------------------------------------------ |
| Root     | `footer`          | core `Tile` | The target element. Carries the content info landmark. |
| Content  | `footer.content`  | `<div>`     | Holds `children`.                                      |
| Trailing | `footer.trailing` | `<div>`     | Docked to the end. Only with the `trailing` snippet.   |

## API

### Types

None.

### Props

Rest props go to the tile's element.

| Prop       | Type                         | Default | Notes                     |
| ---------- | ---------------------------- | ------- | ------------------------- |
| `children` | `Snippet`                    | —       | The content at the start. |
| `class`    | `ClassValue`                 | —       | Root.                     |
| `classes`  | parts: `content`, `trailing` | —       |                           |
| `ref`      | `HTMLElement \| null`        | `null`  | Bindable.                 |

### Snippets

| Snippet    | Argument | Notes                                |
| ---------- | -------- | ------------------------------------ |
| `children` | —        | Optional. Content at the start.      |
| `trailing` | —        | Optional. Content docked to the end. |

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Row.** Content at the start, trailing at the end, vertically centered.
- **Quiet.** Small, muted text and tighter vertical padding than other
  tiles. Links and buttons inside keep their own look and focus ring.
- **Height.** Its natural height. It never grows with the page.
- **Narrow container.** When both parts do not fit on one line, the
  trailing part moves below the content. Text wraps; nothing is cut off.
- **Position.** The last child of the frame. Under a scaffold that scrolls
  inside it stays at the bottom of the screen; under a `Page` with
  `scroll="page"` it follows the content.
- **As a status bar.** A section may carry its own footer with live
  readouts. It is then a named region, not the page's content info: see
  Accessibility.

## Keyboard

None of its own.

## Accessibility

- The root has the content info landmark role. A second footer takes
  `role="region"` and an `aria-label`
  ([foundations](../foundations.md#landmarks)).
- Muted text still meets 4.5:1 against the tile.
- The footer is not a live region. A status that should be announced uses
  core's `Toast`, or core's `announce` function for text that only needs
  to be heard ([announcer](../../core/engines/announcer.md)). A status
  role put on an element that appears together with its text is not
  announced reliably.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="footer"`.

**Recipe** (`recipes.footer`): `base` (the row, the quiet type, the
padding); `parts.content`, `parts.trailing`. The surface is core's `tile`
recipe.

**Component tokens**: none.

## Configuration

- No default props: there is nothing to default.
- Labels and icons: none.

## Usage sketches

```svelte
<Footer>
  Privaty UI · Apache-2.0
  {#snippet trailing()}
    <Kbd>?</Kbd> for shortcuts
  {/snippet}
</Footer>
```

```svelte
<!-- A section's status bar; snippet passed as an attribute -->
<Footer role="region" aria-label="Cellar status" trailing={syncState}>42 orders · 3 pending</Footer>
```

## Decisions

- **Same shape as v0**: a tile row with an end dock. `end` is renamed
  `trailing` to match the shared vocabulary.
- **A real landmark.** v0 rendered a labelled tile; it is now the content
  info landmark, with the role replaceable for section footers.
- **No `label` prop**, as on `Header`.
- **Not a live region.** A bar that announces every change of a counter
  is noise; announcing is opt-in per element.
- **A role given as `undefined` keeps the content info**, as on `Header`.
- **No default props.** The spec listed `defaults.Footer` with nothing in
  it. Corrected when building.

## Acceptance checklist

- [x] Content at the start, trailing docked to the end; trailing drops
      below when narrow.
- [x] Muted text meets contrast in light and dark.
      Core's `contrast.test.ts` holds muted text on a tile, in both themes.
- [x] The root is the content info landmark; `role` and `aria-label`
      replace it.
- [x] Sits at the bottom of a short page inside a `Frame`.
- [x] Links inside show the focus ring.
- [x] Renders identically on server and client.

## Open questions

None.
