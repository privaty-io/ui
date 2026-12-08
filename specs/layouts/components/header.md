# Header

Status: Built (2026-12-08) · Tier 1.0 · Phase L1 · v0: `Header`, reworked

## Purpose

A bar across the top of an application or a section: who this is (the
brand), where you can go (navigation or search in the middle) and what you
can do (actions at the end). It is a core
[`Tile`](../../core/components/tile.md) laid out as a row, and it is the
page's banner landmark.

Use something else when:

| Need                      | Use                                                       |
| ------------------------- | --------------------------------------------------------- |
| The title row of one page | [`PageHeader`](page-header.md)                            |
| The title row of one tile | Core [`TileHeader`](../../core/components/tile-header.md) |
| A quiet bar at the bottom | [`Footer`](footer.md)                                     |

## Anatomy

| Part        | `data-ui`            | Element                           | Notes                                                       |
| ----------- | -------------------- | --------------------------------- | ----------------------------------------------------------- |
| Root        | `header`             | core `Tile`                       | The target element. Carries the banner landmark.            |
| Leading     | `header.leading`     | `<div>`                           | Only with the `leading` snippet.                            |
| Brand       | `header.brand`       | `<div>`, or `<a>` with `homeHref` | Holds title and description, or the `brand` snippet.        |
| Title       | `header.title`       | `<span>`                          |                                                             |
| Description | `header.description` | `<span>`                          |                                                             |
| Content     | `header.content`     | `<div>`                           | Holds `children`. Takes the room between brand and actions. |
| Actions     | `header.actions`     | `<div>`                           | Docked to the end. Holds `actions` and the theme toggle.    |

## API

### Types

None.

### Props

Rest props go to the tile's element.

| Prop          | Type                                                                    | Default | Notes                                                    |
| ------------- | ----------------------------------------------------------------------- | ------- | -------------------------------------------------------- |
| `title`       | `string \| Snippet`                                                     | —       | The product or section name.                             |
| `description` | `string \| Snippet`                                                     | —       | A quiet line beside the title.                           |
| `homeHref`    | `string`                                                                | —       | Makes the brand a link to this address.                  |
| `themeToggle` | `boolean`                                                               | `false` | Adds core's `ThemeToggle` at the end of the actions.     |
| `children`    | `Snippet`                                                               | —       | Free content in the middle: a `NavList`, a search field. |
| `class`       | `ClassValue`                                                            | —       | Root.                                                    |
| `classes`     | parts: `leading`, `brand`, `title`, `description`, `content`, `actions` | —       |                                                          |
| `ref`         | `HTMLElement \| null`                                                   | `null`  | Bindable.                                                |

### Snippets

All optional. Each works inline or as an attribute.

| Snippet    | Argument | Notes                                                                   |
| ---------- | -------- | ----------------------------------------------------------------------- |
| `leading`  | —        | Before the brand. The place for a [`SidebarToggle`](sidebar-toggle.md). |
| `brand`    | —        | Replaces the title and description: a logo, a custom home link.         |
| `children` | —        | The middle.                                                             |
| `actions`  | —        | Controls at the end.                                                    |

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Row.** Leading, brand, content, actions, in that order, vertically
  centered. Content takes the room between brand and actions.
- **Height.** One control tall plus the tile's padding. It does not grow
  with the page and does not shrink below its content.
- **Navigation inside.** A [`NavList`](nav-list.md) placed in `children`
  is horizontal by default.
- **Brand.** With `homeHref` the whole brand block is one link. The title
  does not wrap; it is cut with an ellipsis when there is no room.
- **Narrow container.** The header adapts to its own width, not to the
  viewport:
  1. The description is dropped first.
  2. If the middle content still does not fit beside brand and actions, it
     moves to a second row of its own, under them, at full width.
  3. Actions stay on the first row at the end.
- **Position.** It is an ordinary child of the frame. Under a scaffold
  that scrolls inside (the default) it stays in view. Under a `Page` with
  `scroll="page"` it scrolls away with the page unless made sticky with
  `class`.
- **More than one.** A section can carry its own header below the
  application's. The second one is not the banner: see Accessibility.

## Keyboard

None of its own. Its contents are reached with `Tab` in visual order:
leading, brand link, content, actions.

## Accessibility

- The root has the banner landmark role. Rest props reach it, so a second
  header takes `role="region"` and an `aria-label`
  ([foundations](../foundations.md#landmarks)).
- The title is not a heading: the page's heading is its
  [`PageHeader`](page-header.md). It is the link text when `homeHref` is
  set.
- With a `brand` snippet and `homeHref`, the link needs a name: pass
  `aria-label` on the snippet's content if it is only a logo.
  Development warning when the brand link has no accessible name.
- Reading and tab order match the visual order, also after the middle
  content has moved to the second row.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="header"`, `data-form` once the
header has measured itself (`full`, `brief` without the description,
`wrapped` with the content on a row of its own), `data-wrapped` while the
content is on the second row.

**Recipe** (`recipes.header`): `base` (the row); `parts.leading`,
`parts.brand`, `parts.title`, `parts.description`, `parts.content`,
`parts.actions`. The surface is core's `tile` recipe.

**Component tokens**: none.

## Configuration

- `defaults.Header` — default props (`themeToggle`).
- Labels and icons: none of its own.

## Usage sketches

```svelte
<Header title="Privaty/ui" homeHref="/" themeToggle>
  <NavList aria-label="Site">
    <NavItem href="/" match="exact">Home</NavItem>
    <NavItem href="/app">App</NavItem>
    <NavItem href="/sandbox">Sandbox</NavItem>
  </NavList>
</Header>
```

```svelte
<!-- A section header with actions; snippet passed as an attribute -->
<Header
  title="Cellar Ops"
  description="Stock and deliveries"
  role="region"
  aria-label="Cellar Ops"
  actions={exportActions}
/>
```

```svelte
<!-- Inside a SidebarPage: the toggle goes in front of the brand -->
<Header title="Inventory">
  {#snippet leading()}
    <SidebarToggle showOn="compact" />
  {/snippet}
</Header>
```

## Decisions

- **A tile row with three areas**, carried over from v0. It covered every
  header the playground needed.
- **`description` replaces `subtitle`**, and `title` and `description`
  accept snippets, per the shared vocabulary.
- **`homeHref` is a prop.** Nearly every brand links home; v0 needed the
  `brand` snippet for that.
- **`leading` is new**, for the sidebar toggle. v0 had nowhere to put a
  control before the brand.
- **`themeToggle` stays a boolean.** It is one prop for a control almost
  every header carries.
- **Adapts by its own width.** The same header works full width and in a
  narrower column beside a sidebar.
- **No built-in collapse of the navigation into a menu on small screens**
  in 1.0 (see LY10). A horizontal `NavList` scrolls sideways when it does
  not fit.
- **No `label` prop.** The landmark is named with `aria-label` when it
  needs a name ([foundations](../foundations.md#landmarks)).
- **The narrow forms are measured.** How much room brand, content and
  actions need follows what a project puts there, and a container query
  compares with a fixed length. The header tries its forms on, widest
  first, and keeps the first whose row is one line (`data-form`), as
  core's `Pagination` does. Until it has measured, a server's markup
  included, a container query at the compact width gives the wrapped
  form, so a phone's first paint is right.
- **Content on a row of its own is written after the actions**, so the
  keyboard goes through the header in the order it is seen in. The
  element is moved, not made again: what is typed in a search field there
  is kept.
- **The header is a query container**, and has no width of its own. In a
  box that is as wide as its content it collapses.
- **A role given as `undefined` keeps the banner.** The role is written
  after the rest props and read from them.
- **A brand that is a link and has no name warns in development.**

## Acceptance checklist

- [x] Renders brand, content and actions in a row; content fills the
      middle.
- [x] `homeHref` makes the brand one link with an accessible name.
- [x] `brand` replaces title and description.
- [x] `themeToggle` adds the core toggle after `actions`.
- [x] In a narrow container the description is dropped, then the content
      wraps to a second row; tab order still matches what is seen.
- [ ] A `NavList` inside is horizontal without being told.
      The header says so through the navigation context, which is tested.
      `NavList` is phase L2.
- [x] The root is the banner landmark; `role` and `aria-label` passed as
      props replace it.
- [x] Same height as a tile holding one control, at both densities.
- [x] Renders identically on server and client.
      The server writes no `data-form`. Looked at in the playground in three
      browsers: no hydration warning, and at a phone's width nothing moves
      from the first paint on.

## Open questions

| #    | Question                                                                                      | Leaning                                                                                    |
| ---- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| LY9  | Should there be a `sticky` prop for headers above a page that scrolls?                        | No. One utility class does it, and the default scaffolds keep the header in view anyway.   |
| LY10 | Should a header fold its navigation into a drawer behind a menu button on a compact viewport? | In 1.x, together with LY3. For 1.0, sideways scrolling is predictable and needs no script. |
