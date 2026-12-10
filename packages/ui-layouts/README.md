# @privaty/ui-layouts

Page shells built from `@privaty/ui`: the frame an application sits in,
its header and footer, its navigation, and the scaffolds a route renders
its content into. These are the generic pieces an application is composed
from, not a finished application layout.

```bash
pnpm add @privaty/ui @privaty/ui-layouts
```

> 1.0 is in alpha: install with the `next` tag. `@privaty/ui` is a peer
> dependency at the same version.

Import the package's stylesheet once, after core's:

```css
@import "tailwindcss";
@import "@privaty/ui/theme.css";
@import "@privaty/ui-layouts/theme.css";
```

Everything here is composed of core components only, never of forms or
tables, so the layouts fit any application whether or not it uses the
heavier packages.

## The composition model

1. **`Frame`** is the column an application lives in, as tall as the
   screen, and the only canvas the package owns. Everything else is
   transparent to the canvas, so nesting never doubles gutters or padding.
2. **Bars** (`Header`, `Footer`) are furniture of a layout: they sit in
   the frame, above and below whatever the route renders.
3. **Each route renders one scaffold** (`Page`, `SidebarPage`,
   `CenteredPage`, `ListDetailPage`), which takes the space the bars leave.
4. **Scaffolds nest through `bare`.** A `SidebarPage` in a layout file
   hands its main area, bare, to the scaffold each route below it renders.
5. **Navigation** (`NavList`, `NavItem`, `NavGroup`) goes wherever it is
   needed: in a header, in a sidebar, at the top of a page.

In a SvelteKit application:

```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
  import { Footer, Frame, Header, NavItem, NavList } from "@privaty/ui-layouts";
  import { page } from "$app/state";

  const { children } = $props();
</script>

<Frame currentPath={page.url.pathname}>
  <Header title="Fromage HQ" homeHref="/" themeToggle>
    <NavList aria-label="Site">
      <NavItem href="/" match="exact">Home</NavItem>
      <NavItem href="/app">Back office</NavItem>
    </NavList>
  </Header>

  {@render children()}

  <Footer>Fromage HQ, back office</Footer>
</Frame>
```

```svelte
<!-- src/routes/app/+layout.svelte -->
<script lang="ts">
  import Package from "@lucide/svelte/icons/package";
  import Truck from "@lucide/svelte/icons/truck";
  import { NavGroup, NavItem, NavList, SidebarPage } from "@privaty/ui-layouts";

  const { children } = $props();
</script>

<SidebarPage bare>
  {#snippet sidebar()}
    <NavList aria-label="Back office">
      <NavItem href="/app/stock" icon={Package}>Stock</NavItem>
      <NavGroup label="Admin">
        <NavItem href="/app/suppliers" icon={Truck}>Suppliers</NavItem>
      </NavGroup>
    </NavList>
  {/snippet}

  {@render children()}
</SidebarPage>
```

```svelte
<!-- src/routes/app/stock/+page.svelte -->
<script lang="ts">
  import { Page } from "@privaty/ui-layouts";
</script>

<Page title="Stock" description="What is in the cellar">…</Page>
```

The package does not import SvelteKit. `Frame` is told the current path,
and the navigation below it knows from that which item is the current
page, on a server as well.

## Frame and bars

- **`Frame`** is as tall as the screen, and grows only around a page that
  scrolls as a whole. It provides the current path to the navigation, and
  a skip link to the main area.
- **`Header`** is a bar: a brand (`title`, `description`, `homeHref`, or a
  `brand` snippet), free content in the middle, and `actions` at the end.
  `themeToggle` puts core's `ThemeToggle` there. In a narrow frame it
  takes a narrower form, in an order the keyboard follows.
- **`Footer`** is a quiet bar of fine print, with a `trailing` snippet at
  its end. It doubles as a status bar.

## Navigation

- **`NavList`** is a navigation landmark around a list of items. It lies in
  a column, and in a row inside a `Header`, and brings the current item
  into view.
- **`NavItem`** is a link (`href`) or a button (`onclick`). It is the
  current one when its address matches the current path (`match`: by
  prefix, or `exact`), and the most specific match in a list wins. It takes
  an `icon` and a `trailing` snippet. In a collapsed sidebar it shows its
  icon alone, with its label as a tooltip.
- **`NavGroup`** names a group of items.
- **`getNavContext`** is what those pieces read, for a navigation piece of
  the project's own.

## Page scaffolds

- **`Page`** is one main surface with an optional `title`, `description`
  and `actions`. Its content scrolls inside it, or with `scroll="page"`
  the page scrolls as a whole. `bare` hands the space over as it is, for a
  page that brings its own tiles.
- **`PageHeader`** is a title row of its own: title, description,
  breadcrumbs, a back link and actions.
- **`CenteredPage`** is one card centered in the space: a sign-in, a small
  settings page, an error screen.
- **`SidebarPage`** is a sidebar beside the main content. The sidebar
  collapses to a rail of icons (`collapsed` is bindable), and on a compact
  viewport it leaves for a bar with a toggle that opens it in core's
  `Drawer`. `side="right"` puts it on the other side.
- **`SidebarToggle`** is the button that collapses, expands or opens the
  sidebar, for a place of the page's own choosing.
- **`ListDetailPage`** is a list beside the detail of the chosen entry.
  Both show on a large screen and one at a time on a compact one, and the
  focus moves with the view. What is open is state (`open` is bindable) or
  a route:

  ```svelte
  <ListDetailPage
    data-sveltekit-reset="false"
    open={order !== undefined}
    listTitle="Orders"
    detailTitle={order ? `Order ${order.id}` : undefined}
    backHref="/app/orders"
  >
    {#snippet list()}
      <NavList aria-label="Orders">
        {#each orders as { id, customer } (id)}
          <NavItem href={`/app/orders/${id}`}>{id}, {customer}</NavItem>
        {/each}
      </NavList>
    {/snippet}
    {#snippet detail()}
      {@render children()}
    {/snippet}
  </ListDetailPage>
  ```

Every scaffold is a landmark with the right role, and a server renders the
arrangement for a small screen and for a large one, so the first paint is
right on either.

## Configuration

The labels of the package are in core's config (`labels.sidebarPage`,
`labels.listDetailPage` and the others), its look is in `recipes`, and
`defaults` takes default props for each component. The sizes of the bars
and the sidebar are `--ui-…` tokens.

## Entry points

| Entry                           | Holds                                       |
| ------------------------------- | ------------------------------------------- |
| `@privaty/ui-layouts`           | Every component, `getNavContext`, the types |
| `@privaty/ui-layouts/theme.css` | The package's stylesheet                    |

Not in the package: panes a user docks, resizes or rearranges, one
locked-in application shell, and sections for a marketing page. The
specification is in [`specs/layouts`](../../specs/layouts).

## License

Apache-2.0
