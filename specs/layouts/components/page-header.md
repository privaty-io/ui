# PageHeader

Status: Approved · Tier 1.0 · Phase L1 · v0: new

## Purpose

The title row of a page: its heading, a line of description, where it sits
in the application (breadcrumbs or a back link) and the page's actions.
It holds the page's `<h1>`.

A [`Page`](page.md) renders one for its `title`. Use it directly for a
header with breadcrumbs or a back link, or inside a `bare` scaffold.

Use something else when:

| Need                      | Use                                                       |
| ------------------------- | --------------------------------------------------------- |
| The title row of a tile   | Core [`TileHeader`](../../core/components/tile-header.md) |
| The application's top bar | [`Header`](header.md)                                     |
| A heading inside content  | A plain heading element                                   |

## Anatomy

| Part        | `data-ui`                 | Element                | Notes                                                         |
| ----------- | ------------------------- | ---------------------- | ------------------------------------------------------------- |
| Root        | `page-header`             | `<div>`                | The target element.                                           |
| Breadcrumbs | `page-header.breadcrumbs` | `<div>`                | Only with the `breadcrumbs` snippet. Above the title row.     |
| Leading     | `page-header.leading`     | `<div>`                | Only with the `leading` snippet. Before the title.            |
| Back        | `page-header.back`        | core `Link`, icon only | Only with `backHref`. Before the title.                       |
| Title       | `page-header.title`       | `<h1>`                 |                                                               |
| Description | `page-header.description` | `<p>`                  | Only with `description`.                                      |
| Actions     | `page-header.actions`     | `<div>`                | Only with the `actions` snippet. At the end of the title row. |
| Content     | `page-header.content`     | `<div>`                | Only with `children`. A row under the title.                  |

## API

### Types

None.

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLDivElement>`, minus `title` (redefined: ours is the
visible heading).

| Prop          | Type                                                                                  | Default                  | Notes                                                                 |
| ------------- | ------------------------------------------------------------------------------------- | ------------------------ | --------------------------------------------------------------------- |
| `title`       | `string \| Snippet`                                                                   | required                 | The page's heading.                                                   |
| `description` | `string \| Snippet`                                                                   | —                        | Muted text under the title.                                           |
| `backHref`    | `string`                                                                              | —                        | Shows a back link to this address before the title.                   |
| `backLabel`   | `string`                                                                              | `labels.pageHeader.back` | The back link's accessible name. Say where it goes: "Back to orders". |
| `class`       | `ClassValue`                                                                          | —                        | Root.                                                                 |
| `classes`     | parts: `breadcrumbs`, `leading`, `back`, `title`, `description`, `actions`, `content` | —                        |                                                                       |
| `ref`         | `HTMLDivElement \| null`                                                              | `null`                   | Bindable.                                                             |

### Snippets

All optional. Each works inline or as an attribute.

| Snippet       | Argument | Notes                                                                                                 |
| ------------- | -------- | ----------------------------------------------------------------------------------------------------- |
| `breadcrumbs` | —        | The trail above the title: core's `Breadcrumbs`, or any content.                                      |
| `leading`     | —        | Before the title: a [`SidebarToggle`](sidebar-toggle.md), an avatar, a status icon.                   |
| `actions`     | —        | The page's actions, at the end.                                                                       |
| `children`    | —        | A row under the title: sub-navigation ([`NavList`](nav-list.md) with `variant="underline"`), filters. |

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Layout.** Breadcrumbs on their own line; then leading, back link,
  title and description at the start with actions at the end; then the
  content row.
- **Title.** Wraps onto further lines and is never cut: it is the page's
  heading.
- **Back link.** An icon-only link with the `chevronLeft` icon. It is a
  real link to `backHref`, not a history step, so it works after a reload
  and when the page was opened directly.
- **Breadcrumbs and back link together.** Both may be given; on a narrow
  container the breadcrumbs are hidden and the back link remains, as the
  shorter way up.
- **Narrow container.** By its own width: actions move to a line of their
  own under the title and description. Nothing is hidden except the
  breadcrumbs, and only when there is a back link.
- **Position.** Scrolls with the page's content. Sticky is a `class`.
- **Spacing.** Separated from the content below by space only, from
  tokens; no border in the default look.

## Keyboard

None of its own. Tab order follows the visual order: breadcrumbs, leading,
back link, actions, content row.

## Accessibility

- The title is the page's `<h1>`. Use one `PageHeader` per page.
  Development warning when two are present.
- The back link's name is `backLabel`; its icon is hidden from assistive
  technology.
- The description is a paragraph after the heading; it is not attached to
  the heading with ARIA.
- When breadcrumbs are hidden on a narrow container they are removed from
  the accessibility tree too, and the back link stands in for them.
- A `Page` that renders this header is named by its title.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="page-header"`, `data-stacked` while
the actions are on their own line.

**Recipe** (`recipes.pageHeader`): `base`; `parts.breadcrumbs`,
`parts.leading`, `parts.back`, `parts.title`, `parts.description`,
`parts.actions`, `parts.content`.

**Component tokens**: `--ui-page-header-title-size` (defaults to the `xl`
type step).

## Configuration

- `defaults.PageHeader` — default props.
- Labels: `labels.pageHeader.back` ("Back").
- Icons: `chevronLeft`.

## Usage sketches

```svelte
<!-- Rendered for you -->
<Page title="Inventory">…</Page>
```

```svelte
<!-- Written out: a detail page -->
<Page>
  <PageHeader
    title={order.id}
    description={order.customer}
    backHref="/app/orders"
    backLabel="Back to orders"
  >
    {#snippet actions()}
      <Button variant="primary">Mark packed</Button>
    {/snippet}
  </PageHeader>

  <OrderDetails {order} />
</Page>
```

```svelte
<!-- Sub-navigation under the title; snippets as attributes -->
<PageHeader title="Settings" breadcrumbs={trail} actions={saveActions}>
  <NavList orientation="horizontal" variant="underline" aria-label="Settings">
    <NavItem href="/settings/profile">Profile</NavItem>
    <NavItem href="/settings/billing">Billing</NavItem>
  </NavList>
</PageHeader>
```

## Decisions

- **A component for the page's title row.** Every v0 page wrote its own
  heading, spacing and action row. The `<h1>` of a page should not be
  restyled per route.
- **Separate from core's `TileHeader`.** A tile's header names one pane; a
  page's header also says where the page sits (breadcrumbs, back) and
  holds its sub-navigation. `TileHeader` stays for tiles.
- **`breadcrumbs` is a snippet, not a data prop.** Core's `Breadcrumbs` is
  a later tier; a snippet works before it exists and with a project's own
  trail.
- **The back link is a link.** A history step breaks on a reload and on
  deep links.
- **Always an `<h1>`.** A page has one main heading and this is it; panes
  inside a page use `TileHeader` at lower levels.
- **Adapts by its own width**, so it behaves the same full width and
  beside a sidebar.

## Acceptance checklist

- [ ] Renders an `<h1>` with the title; the description as a paragraph.
- [ ] `backHref` renders an icon link with the given accessible name.
- [ ] `breadcrumbs`, `leading`, `actions` and `children` render in their
      places, inline and as attributes.
- [ ] In a narrow container the actions move under the title; with a back
      link present, the breadcrumbs are hidden and removed from the
      accessibility tree.
- [ ] The title wraps and is never cut.
- [ ] Two `PageHeader`s on a page warn in development.
- [ ] Tab order matches the visual order.
- [ ] Renders identically on server and client.

## Open questions

| #    | Question                                                                         | Leaning                                                                       |
| ---- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| LY16 | Should the heading level be configurable, for a `PageHeader` used inside a pane? | No. Inside a pane the header is a `TileHeader`. One `PageHeader`, one `<h1>`. |
