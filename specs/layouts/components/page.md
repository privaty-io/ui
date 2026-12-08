# Page

Status: Built (2026-12-08) · Tier 1.0 · Phase L1 · v0: `Page`, reworked

## Purpose

The plain page scaffold: one main surface in whatever space the layout
around it leaves. It is what most routes render. The surface is a core
[`Tile`](../../core/components/tile.md) and the page's main landmark.

Use something else when:

| Need                                       | Use                                     |
| ------------------------------------------ | --------------------------------------- |
| Navigation beside the content              | [`SidebarPage`](sidebar-page.md)        |
| One small card in the middle of the screen | [`CenteredPage`](centered-page.md)      |
| A list beside the chosen entry             | [`ListDetailPage`](list-detail-page.md) |
| A surface inside a page                    | Core `Tile`                             |

## Anatomy

| Part    | `data-ui`      | Element                            | Notes                                                                     |
| ------- | -------------- | ---------------------------------- | ------------------------------------------------------------------------- |
| Root    | `page`         | core `Tile`; a `<div>` with `bare` | The target element. The main landmark. The part that scrolls, by default. |
| Header  | `page-header`  | —                                  | A [`PageHeader`](page-header.md). Only when `title` is given.             |
| Content | `page.content` | `<div>`                            | Holds `children`; the width-capped column. Not rendered with `bare`.      |

## API

### Types

```ts
type PageScroll = "content" | "page";
```

### Props

Rest props go to the root. Without `bare`, the tile's own props (such as
`flush`) are accepted and forwarded.

| Prop          | Type                       | Default     | Notes                                                                                           |
| ------------- | -------------------------- | ----------- | ----------------------------------------------------------------------------------------------- |
| `title`       | `string \| Snippet`        | —           | The page's heading. Renders a `PageHeader` as the first child.                                  |
| `description` | `string \| Snippet`        | —           | Supporting text under the title. Needs `title`.                                                 |
| `scroll`      | `PageScroll`               | `"content"` | What scrolls. See [Behavior](#behavior).                                                        |
| `bare`        | `boolean`                  | `false`     | No tile: `children` are rendered straight into the space, for pages that bring their own tiles. |
| `children`    | `Snippet`                  | required    | The content.                                                                                    |
| `class`       | `ClassValue`               | —           | Root.                                                                                           |
| `classes`     | parts: `header`, `content` | —           | `header` lands on the `PageHeader` root.                                                        |
| `ref`         | `HTMLElement \| null`      | `null`      | Bindable.                                                                                       |

`title`, `description` and `actions` are passed to the `PageHeader`
unchanged. For a header with breadcrumbs or a back link, leave them out
and write a `PageHeader` as the first child.

### Snippets

| Snippet    | Argument | Notes                                                       |
| ---------- | -------- | ----------------------------------------------------------- |
| `children` | —        | Required.                                                   |
| `actions`  | —        | Optional. Controls at the end of the header. Needs `title`. |

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Fills its space.** The frame's remaining column, a bounded container,
  or the `bare` main area of a `SidebarPage`
  ([foundations](../foundations.md#sizing-in-the-frame)).
- **`scroll="content"`** (the application stance). The page is pinned to
  the space it has, and its content scrolls inside the tile. Bars around
  it stay in view.
- **`scroll="page"`** (the document stance). The tile grows with its
  content and the page itself scrolls. A footer follows the content
  instead of sitting at the bottom of the screen. For long-form content
  that should simply run down the page.
- **Content width.** `children` sit in a column capped at
  `--ui-page-content-width` and centered in the tile. The token has no
  default, so the column is full width until a project sets it.
- **`bare`.** No tile and no content column: `children` are laid out by
  the project (usually several tiles with the gutter between them) and the
  canvas shows through. The root still fills the space, still follows
  `scroll`, and is still the main landmark.
- **Header.** With `title`, a `PageHeader` is the first thing in the tile
  and scrolls with the content.
- **Small screens.** No arrangement of its own. The tile's padding follows
  density tokens.
- **Focus.** The root can receive focus from script, so the skip link has
  somewhere to land. It is not a tab stop.

## Keyboard

None of its own. When the content scrolls inside the tile, the tile is a
plain scrolling element and follows the package's rule for scaffold
surfaces ([foundations](../foundations.md#scrolling-and-clipping)).

## Accessibility

- The root has the main landmark role and the id from the `Frame`
  ([foundations](../foundations.md#landmarks)).
- With `title`, the heading is an `<h1>` and names the main area.
- A scrolling tile that overflows and holds nothing focusable is a tab
  stop, so it can be scrolled by keyboard; it is already named and
  identified as the main landmark
  ([foundations](../foundations.md#scrolling-and-clipping)).
- Development warning: `description` or `actions` without `title`.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="page"`, `data-scroll`, `data-bare`
(when `bare`).

**Recipe** (`recipes.page`): `base` (filling the space, and the scroll
behavior by `data-scroll`); `parts.header`, `parts.content`. The surface
is core's `tile` recipe.

**Component tokens**: `--ui-page-content-width`.

## Configuration

- `defaults.Page` — default props (`scroll`).
- Labels and icons: none.

## Usage sketches

```svelte
<Page title="Inventory" description="Everything in the cellar">
  {#snippet actions()}
    <Button variant="primary" icon={PlusIcon}>Add item</Button>
  {/snippet}

  <InventoryTable />
</Page>
```

```svelte
<!-- Long-form content: the page scrolls -->
<Page scroll="page" title="Release notes">…</Page>
```

```svelte
<!-- A dashboard that brings its own tiles -->
<Page bare class="grid grid-cols-3 gap-ui-gutter">
  <Tile title="Stock">…</Tile>
  <Tile title="Orders">…</Tile>
  <Tile title="Deliveries">…</Tile>
</Page>
```

## Decisions

- **`scroll` replaces `flow`.** v0's boolean did not say what it changed.
  The two values name what scrolls.
- **`bare` stays a boolean**, carried over from v0. There is no third way
  to have or not have the tile.
- **`title` on the page**, as core's `Tile` has `title`: the common case
  is one tag. v0 pages each wrote their own heading row.
- **The page is the main landmark.** v0 rendered a tile labelled
  "Content"; a real landmark is what the skip link and screen readers
  need.
- **A content column with a token.** The playground wrapped every page's
  content in the same width-capping `div`.
- **No knowledge of headers, footers or sidebars.** Carried over from v0:
  those belong to the layout around the page.
- **No `scrolls` axis in the recipe.** A recipe has the axes core gives
  it, and what scrolls is none of them. The two stances are classes of
  `base` that go by `data-scroll`. Corrected when building.
- **A page that scrolls as a whole has no height of its own.** It is as
  tall as what it holds and at least as tall as its space, and gives way
  to nothing: in a space with a height (a scaffold that scrolls for it) it
  grows all the same.
- **`bare` has no arrangement of its own**, as the behavior says: a class
  of the project's (`grid grid-cols-3 gap-ui-gutter`) is all there is. In
  a grid the header takes a row of its own.
- **The tab stop of a page that overflows is core's** (`scrollEdges`,
  which core exports for it), and the page stays the main landmark while
  it is one. In Firefox a scroller is a tab stop of the browser's own, as
  recorded for core's `ScrollArea`.
- **`role` and `id` given as `undefined` keep the main role and the
  frame's id.**
- **A description or actions without a title warn in development.**

## Acceptance checklist

- [x] Fills a frame's remaining column and a bounded container.
- [x] `scroll="content"`: bars stay in view and the tile scrolls.
- [x] `scroll="page"`: the frame grows, the page scrolls, the footer
      follows the content.
- [x] `title`, `description` and `actions` render a `PageHeader` with an
      `<h1>`.
- [x] `bare`: no tile, children rendered directly, still the main
      landmark, canvas visible between the project's tiles.
- [x] `--ui-page-content-width` caps and centers the content column.
- [x] The root carries the main role and the frame's `mainId`, and can be
      focused from script.
- [x] A scrolling tile with no focusable content can be scrolled by
      keyboard.
- [x] Tile props such as `flush` are forwarded.

## Open questions

| #    | Question                                                                                          | Leaning                                                                                       |
| ---- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| LY15 | With `scroll="content"`, should the `PageHeader` stay fixed at the top while the content scrolls? | No by default: it scrolls with the content, as in v0. A project makes it sticky with `class`. |
