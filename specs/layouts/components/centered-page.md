# CenteredPage

Status: Built (2026-12-08) · Tier 1.0 · Phase L1 · v0: `CenteredPage`, reworked

## Purpose

One card centered in the available space: a sign-in screen, a small
settings form, a confirmation, an error page. The card is a core
[`Tile`](../../core/components/tile.md) and the page's main landmark.

Use something else when:

| Need                          | Use                                              |
| ----------------------------- | ------------------------------------------------ |
| A full page of content        | [`Page`](page.md)                                |
| A card above the current page | Core [`Dialog`](../../core/components/dialog.md) |
| "Nothing here" inside a page  | Core `EmptyState`                                |

## Anatomy

| Part   | `data-ui`              | Element     | Notes                                                              |
| ------ | ---------------------- | ----------- | ------------------------------------------------------------------ |
| Root   | `centered-page`        | `<div>`     | Fills the space and centers the column. Takes `class`.             |
| Column | `centered-page.column` | `<div>`     | The width-capped column holding card and footer.                   |
| Card   | `centered-page.card`   | core `Tile` | The target element. The main landmark. Holds title and `children`. |
| Footer | `centered-page.footer` | `<div>`     | Only with the `footer` snippet. A quiet line under the card.       |

## API

### Types

None.

### Props

Rest props go to the card.

| Prop          | Type                                                 | Default  | Notes                                           |
| ------------- | ---------------------------------------------------- | -------- | ----------------------------------------------- |
| `title`       | `string \| Snippet`                                  | —        | The card's heading, and the page's `<h1>`.      |
| `description` | `string \| Snippet`                                  | —        | Supporting text under the title. Needs `title`. |
| `size`        | `Size`                                               | `"md"`   | The card's width. Not taken from density.       |
| `children`    | `Snippet`                                            | required | The card's content.                             |
| `class`       | `ClassValue`                                         | —        | Root.                                           |
| `classes`     | parts: `column`, `card`, `header`, `title`, `footer` | —        |                                                 |
| `ref`         | `HTMLElement \| null`                                | `null`   | Bindable. The card.                             |

### Snippets

| Snippet    | Argument | Notes                                                       |
| ---------- | -------- | ----------------------------------------------------------- |
| `children` | —        | Required.                                                   |
| `footer`   | —        | Optional. Under the card: a sign-up link, legal fine print. |

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Centered** on both axes in the space it fills
  ([foundations](../foundations.md#sizing-in-the-frame)).
- **Width.** The `size`'s token width, and never wider than the space.
  The gutter around it is the frame's canvas's.
- **Taller than the space.** The scaffold scrolls and the card starts at
  the top. Centering never pushes the top of a tall card out of reach.
- **Title.** Rendered as the card's header, at heading level 1.
- **Inset.** The card has more padding than an ordinary tile: a lone card
  reads better with room around its content.
- **Footer.** Small, muted, centered under the card, inside the same
  column.
- **Small screens.** The same arrangement. On a compact viewport the card
  takes the full width minus the gutters whatever its `size`. With an
  on-screen keyboard open, the focused field stays visible and the card
  scrolls instead of being squeezed.
- **Canvas.** Transparent to it, like every scaffold: inside a `Frame` the
  frame's canvas is the ground.

## Keyboard

None of its own.

## Accessibility

- The card has the main landmark role and the frame's `mainId`
  ([foundations](../foundations.md#landmarks)).
- With `title`, the card is named by it and the title is an `<h1>`.
  Without `title`, pass `aria-label`; it reaches the card.
- Footer text meets 4.5:1 against the canvas, not against the tile.
- When the card is taller than the space, the root scrolls
  ([foundations](../foundations.md#scrolling-and-clipping)). If the card
  then holds nothing focusable, the root is a tab stop and is a group
  named by the card's title, or by the card's `aria-label`.
- Development warning: `description` without `title`.

## Forms

None. A form inside the card behaves as anywhere else.

## Styling hooks

**Attributes on the root**: `data-ui="centered-page"`, `data-size` (always
present: the size does not come from density).

**Recipe** (`recipes.centeredPage`): `base`; `sizes.sm` / `md` / `lg`;
`parts.column`, `parts.card`, `parts.header`, `parts.title`,
`parts.footer`. The card's surface is core's `tile` recipe, and its header
core's `TileHeader`, which the two parts land on.

**Component tokens**: `--ui-centered-page-width-sm`, `-md`, `-lg`;
`--ui-centered-page-padding` (the card's inset).

## Configuration

- `defaults.CenteredPage` — default props (`size`).
- Labels and icons: none.

## Usage sketches

```svelte
<CenteredPage title="Sign in" size="sm">
  <TextInput label="Email" type="email" name="email" />
  <PasswordInput label="Password" name="password" />
  <Button variant="primary" type="submit">Sign in</Button>

  {#snippet footer()}
    No account? <Link href="/sign-up">Create one</Link>
  {/snippet}
</CenteredPage>
```

```svelte
<!-- An error page; snippet passed as an attribute -->
<CenteredPage aria-label="Page not found" footer={homeLink}>
  <EmptyState title="Page not found" description="The address may have changed." />
</CenteredPage>
```

## Decisions

- **`size` replaces `width`**, and the four ad hoc widths of v0 become
  three sizes backed by tokens. A project that needs a fourth adds a size
  to the recipe.
- **`size` does not follow density.** It is a width, not a control
  height; core's `Dialog` and `Drawer` make the same exception.
- **Rest props go to the card.** It is the landmark and the thing a
  consumer would label; `class` stays on the root that does the
  centering.
- **Scrolls from the top when too tall.** Plain centering clips the top
  of an overflowing card, which hides the heading of a long form.
- **Extra inset is part of the scaffold**, carried over from v0, as a
  token.
- **No logo or brand slot.** A logo is content: put it first in
  `children`, or above the card with a wrapper.
- **No gutter of its own.** The spec had the card stay a gutter from
  each edge of the space. Inside a `Frame` the canvas has that gutter
  already, and nothing else in this package adds outer padding
  ([frame](frame.md#behavior)). Corrected when building.
- **The card's header is larger than a pane's.** It is the page's
  heading: a step up in size, and wrapped where a tile's title is cut.
  The parts `header` and `title` were added for it. The inset is four
  times a tile's padding by default.
- **The page names its card itself**, by the title's id, so the name is
  in a server's markup. A `TileHeader` names its tile only once it is in
  the page.
- **The root is the tab stop of a card that overflows and holds none**,
  as a group named by the card's title, or by the card where it has an
  `aria-label` and no title.
- **A description without a title warns in development.**

## Acceptance checklist

- [x] The card is centered on both axes in a frame and in a bounded
      container.
- [x] Each size has its token width; the card never exceeds the space
      minus gutters.
      Never wider than the space: the gutter is the frame's (see Decisions).
- [x] A card taller than the space scrolls from its top.
- [x] `title` renders an `<h1>` and names the card; `aria-label` reaches
      the card when there is no title.
- [x] The card carries the main role and the frame's `mainId`.
- [x] The footer renders under the card and meets contrast on the canvas.
      Core's `contrast.test.ts` holds muted text on the canvas, in both themes.
- [x] On a compact viewport the card is full width minus gutters.
- [x] A focused field stays visible above the on-screen keyboard.
      Safari in the iOS Simulator: a finger on the first field of a card
      brings the keyboard, and the phone calls the field visible above it.
      A field low in a card taller than the screen was not tried.

## Open questions

None.
