# `@privaty/ui-layouts`

Status: Approved

Page shells: the frame an application sits in, its header and footer, its
navigation, and the scaffolds a route renders its content into. Everything
here is composed from [core](../core/README.md) components and follows
[the conventions](../conventions.md).

## Contents

- [Scope](#scope)
- [The composition model](#the-composition-model)
- [Catalogue](#catalogue)
- [What it needs from core](#what-it-needs-from-core)
- [Build phases](#build-phases)
- [Renames from v0](#renames-from-v0)
- [Decisions](#decisions)
- [Open questions](#open-questions)

## Scope

**In this package:** the app frame, the header and footer bars, navigation
lists and items, the page header, and four page scaffolds (plain, with a
sidebar, centered, list and detail).

**Core's, used here and never duplicated:**

| Need                                      | Core component                                                                                                                    |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| The canvas and the surfaces on it         | [`Canvas`](../core/components/canvas.md), [`Tile`](../core/components/tile.md), [`TileHeader`](../core/components/tile-header.md) |
| The sidebar on a small screen             | [`Drawer`](../core/components/drawer.md)                                                                                          |
| Jumping past navigation                   | [`SkipLink`](../core/components/skip-link.md)                                                                                     |
| A navigation list that scrolls            | [`ScrollArea`](../core/components/scroll-area.md)                                                                                 |
| A navigation label too long for its place | [`Truncate`](../core/components/truncate.md)                                                                                      |
| The trail of pages above the current one  | [`Breadcrumbs`](../core/components/breadcrumbs.md)                                                                                |
| Tabs that switch panels on one page       | [`Tabs`](../core/components/tabs.md)                                                                                              |
| Dropdowns of actions (a user menu)        | [`Menu`](../core/components/menu.md)                                                                                              |
| The theme switch                          | `ThemeToggle` ([theme switching](../core/foundations/theme-switching.md))                                                         |
| Panes the user can resize                 | [`SplitPane`](../core/components/later.md#splitpane), a later, low-priority item                                                  |
| The compact-viewport definition           | `getUiViewport` ([presentation engine](../core/engines/presentation.md))                                                          |

**The project's:**

- Routing. This package has no dependency on SvelteKit or any router. The
  project tells it the current path once
  ([foundations](foundations.md#navigation-context)).
- Which routes use which scaffold, and what goes in the bars.
- Persisting preferences such as a collapsed sidebar.
- Content: this package has no opinion about what is inside a page.

**Not goals:**

- Window management of any kind (D5): no popout, docking, minimizing or
  user-rearrangeable panes. Scaffolds have fixed regions with widths set by
  tokens.
- A single locked-in application shell. The pieces are defaults that
  compose; none requires another. Carried over from v0.
- Anything from `@privaty/ui-forms` or `@privaty/ui-tables`. This package
  imports core only, enforced by lint as in v0.
- Marketing-page sections (heroes, feature grids, pricing). See
  [LY4](#open-questions).

**Public surface.** Two entry points:

| Entry                           | Holds                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------- |
| `@privaty/ui-layouts`           | Every component, `getNavContext`, and types, as named exports                   |
| `@privaty/ui-layouts/theme.css` | This package's Tailwind source scanning, imported once after core's `theme.css` |

Peer dependencies: `@privaty/ui` and `svelte`. No runtime dependencies.

## The composition model

Carried over from v0, where it was arrived at after two rejected attempts
at an all-in-one shell:

1. **`Frame`** is the column an application lives in, and the only canvas
   this package owns. Everything else is transparent to the canvas, so
   nesting never doubles gutters or padding.
2. **Bars** (`Header`, `Footer`) are furniture of a layout: they sit in the
   frame, above and below whatever the route renders, and keep their
   natural height.
3. **Each route renders one scaffold** (`Page`, `SidebarPage`,
   `CenteredPage`, `ListDetailPage`), which takes the space the bars leave.
   Scaffolds take no header or footer of the application; those belong to
   the layout around them.
4. **Scaffolds nest through `bare`.** A `SidebarPage` in a layout file can
   hand its main area, bare, to the scaffold each route below it renders.
5. **Navigation** (`NavList`, `NavItem`, `NavGroup`) goes wherever it is
   needed: in a header, in a sidebar, at the top of a page.

```svelte
<!-- root layout -->
<Frame currentPath={page.url.pathname}>
  <Header title="Fromage HQ" homeHref="/" themeToggle>
    <NavList aria-label="Site">
      <NavItem href="/" match="exact">Home</NavItem>
      <NavItem href="/app">App</NavItem>
    </NavList>
  </Header>

  {@render children()}

  <Footer>Fromage HQ · back office</Footer>
</Frame>

<!-- a section layout below it -->
<SidebarPage>
  {#snippet sidebar()}
    <NavList aria-label="Back office">
      <NavItem href="/app/inventory" icon={BoxesIcon}>Inventory</NavItem>
      <NavItem href="/app/suppliers" icon={FactoryIcon}>Suppliers</NavItem>
    </NavList>
  {/snippet}

  {@render children()}
</SidebarPage>
```

The rules every component here shares (landmarks, the first paint on small
screens, the navigation context, tokens, recipes and labels) are in
[foundations.md](foundations.md).

## Catalogue

- **Tier** — `1.0`: required for this package's 1.0. `1.x`: follows soon
  after. `Later`: built when a project needs it.
- **Phase** — build order, see [Build phases](#build-phases).
- **Spec** — `—` not started, then `Draft`, `In review`, `Approved`,
  `Built`.

Totals: 12 components in tier 1.0, 1 in 1.x, 1 later, plus the foundations.

### Foundations

| Name                | What it is                                                                                                                | In v0                           | Tier | Phase | Spec                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ---- | ----- | -------------------------- |
| Package foundations | Tokens, recipes, labels and icons this package adds; landmark rules; the small-screen first paint; the navigation context | `layoutsTheme`, the nav context | 1.0  | L0    | [Approved](foundations.md) |

### Frame and bars

| Name     | What it is                                                                | In v0  | Tier | Phase | Spec                             |
| -------- | ------------------------------------------------------------------------- | ------ | ---- | ----- | -------------------------------- |
| `Frame`  | The app column on the canvas; provides the current path and the skip link | Exists | 1.0  | L1    | [Approved](components/frame.md)  |
| `Header` | A bar: brand, free middle content, actions                                | Exists | 1.0  | L1    | [Approved](components/header.md) |
| `Footer` | A quiet bar of fine print; doubles as a status bar                        | Exists | 1.0  | L1    | [Approved](components/footer.md) |

### Navigation

| Name       | What it is                                                      | In v0                          | Tier | Phase | Spec                                |
| ---------- | --------------------------------------------------------------- | ------------------------------ | ---- | ----- | ----------------------------------- |
| `NavList`  | A navigation landmark holding items, vertical or horizontal     | `NavList` and `HeaderNav`      | 1.0  | L2    | [Approved](components/nav-list.md)  |
| `NavItem`  | One destination or action; knows whether it is the current page | Exists                         | 1.0  | L2    | [Approved](components/nav-item.md)  |
| `NavGroup` | A labelled group of items                                       | New (v0: hand-placed dividers) | 1.0  | L2    | [Approved](components/nav-group.md) |

### Page scaffolds

| Name             | What it is                                                                          | In v0                              | Tier  | Phase | Spec                                       |
| ---------------- | ----------------------------------------------------------------------------------- | ---------------------------------- | ----- | ----- | ------------------------------------------ |
| `Page`           | One main surface; content scrolls inside it, or the page scrolls                    | Exists                             | 1.0   | L1    | [Approved](components/page.md)             |
| `PageHeader`     | A page's title row: title, description, breadcrumbs, back link, actions             | New                                | 1.0   | L1    | [Approved](components/page-header.md)      |
| `CenteredPage`   | One card centered in the space: sign-in, small settings, error screens              | Exists                             | 1.0   | L1    | [Approved](components/centered-page.md)    |
| `SidebarPage`    | A sidebar beside the main content; a rail when collapsed, a drawer on small screens | Exists, on a resizable split       | 1.0   | L3    | [Approved](components/sidebar-page.md)     |
| `SidebarToggle`  | The button that collapses, expands or opens the sidebar                             | New (v0: hand-built per project)   | 1.0   | L3    | [Approved](components/sidebar-toggle.md)   |
| `ListDetailPage` | A list beside the detail of the chosen entry; one at a time on small screens        | `ListDetail`, on a resizable split | 1.0   | L3    | [Approved](components/list-detail-page.md) |
| `ErrorPage`      | A `CenteredPage` preset for not-found and error screens                             | New                                | 1.x   | L4    | —                                          |
| `Hero`           | A large introductory section for a landing page                                     | Parked in v0                       | Later | L4    | —                                          |

### Planned enhancements to 1.0 components

Not new components; listed so they are not forgotten.

| Enhancement                                                       | On                              | Tier  | Depends on             |
| ----------------------------------------------------------------- | ------------------------------- | ----- | ---------------------- |
| A group in a horizontal list opens as a dropdown                  | `NavGroup`                      | 1.x   | Core `Menu`            |
| Groups that open and close; nested items                          | `NavGroup`                      | 1.x   | Core `Collapsible`     |
| A horizontal list that folds what does not fit into a "More" menu | `NavList`                       | 1.x   | Core `Menu`            |
| A sidebar toggle in a bar outside the `SidebarPage`               | `SidebarToggle`, `Frame`        | 1.x   | [LY3](#open-questions) |
| User-resizable sidebar and list pane                              | `SidebarPage`, `ListDetailPage` | Later | Core `SplitPane`       |

## What it needs from core

Things this package relies on from core that were not clearly provided
when this spec was first written. Each was a request to core, not something
to work around here. The last column says where it stands.

| #   | Need                                                                                                                                                         | Why                                                                                                                                                                                                                                       | Where it stands                                                                                                                                                                                                         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| N1  | **A CSS form of the compact breakpoint**: a Tailwind variant and its negation, from the same value script uses.                                              | A server-rendered page must already be laid out for a phone before any script runs ([foundations](foundations.md#the-first-paint-on-a-small-screen)). `getUiViewport` is `false` until hydration by design, so script alone cannot do it. | Provided. The breakpoint is the theme value `--breakpoint-ui-compact` with the variants `max-ui-compact:` and `ui-compact:`, and script reads the same value ([core tokens](../core/foundations/tokens.md#breakpoint)). |
| N2  | **`SkipLink` in core 1.0.**                                                                                                                                  | `Frame` renders it. A layouts 1.0 without a skip link does not meet the accessibility baseline.                                                                                                                                           | Provided: `SkipLink` is tier 1.0 in core (decided 2026-12-01).                                                                                                                                                          |
| N3  | **A `role` passed to `Tile` is honored** (`"main"`, `"banner"`, `"contentinfo"`, `"complementary"`) and composes with the name a tile takes from its header. | Bars and main areas are tiles and must also be the page's landmarks. Core has no element polymorphism, so the role is the way.                                                                                                            | Provided. Rest props replace a component's default attributes on the target element ([conventions §6](../conventions.md#6-the-element-contract)).                                                                       |
| N4  | **The pattern for a sibling package's stylesheet**: a package ships its own `theme.css` with its source scanning, imported after core's.                     | Core's theming spec described only its own file.                                                                                                                                                                                          | Provided ([theming, Delivery](../core/foundations/theming.md#delivery)).                                                                                                                                                |
| N5  | **`ScrollArea` and `Truncate` in core 1.0.**                                                                                                                 | `NavList` scrolls inside a `ScrollArea` and `NavItem` clips its label with a `Truncate` ([foundations](foundations.md#scrolling-and-clipping)). Writing either behavior again here would duplicate core.                                  | Provided: both are tier 1.0 in core (decided 2026-12-01).                                                                                                                                                               |

## Build phases

Layouts is built after the core phases it depends on.

| Phase | Builds                        | Contents                                                              | Needs from core                                                                                    |
| ----- | ----------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| L0    | Foundations                   | `theme.css`, recipes, labels, icons, config types, navigation context | Core phase 0; N1, N4                                                                               |
| L1    | Frame, bars, static scaffolds | `Frame`, `Header`, `Footer`, `Page`, `PageHeader`, `CenteredPage`     | Core phase 1 (`Canvas`, `Tile`, `TileHeader`, `Link`, `IconButton`, `SkipLink`), `ThemeToggle`, N3 |
| L2    | Navigation                    | `NavList`, `NavItem`, `NavGroup`                                      | Core phase 1 (`Divider`, `ScrollArea`), core phase 3 (`Tooltip`, `Truncate`)                       |
| L3    | Responsive scaffolds          | `SidebarPage`, `SidebarToggle`, `ListDetailPage`                      | Core phase 3 (`Drawer`, presentation, presence, focus scope), `EmptyState`                         |
| L4    | The rest                      | `ErrorPage`, the planned enhancements, then later items on demand     | Core `Menu`, `Collapsible`, `Breadcrumbs`, `SplitPane` as each needs                               |

## Renames from v0

| v0                                                                                                                      | v1                                                                             | Why                                                                                    |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `HeaderNav`                                                                                                             | `NavList` with `orientation="horizontal"` (its default inside a `Header`)      | Only the axis differed. One name for direction (conventions §3).                       |
| `ListDetail`                                                                                                            | `ListDetailPage`                                                               | Every scaffold ends in `Page`; the last word says what kind of thing it is.            |
| `layoutsTheme`                                                                                                          | Recipes: `recipes.header`, `recipes.navItem`, …                                | Skin is data a project can override ([foundations](foundations.md#recipes)).           |
| `setNavContext`, `getNavContext` (`compact` only)                                                                       | `getNavContext()`, read-only: `currentPath`, `orientation`, `collapsed`        | The providers are now `Frame`, `NavList` and `SidebarPage`.                            |
| `current` computed by the project for every item                                                                        | `currentPath` on `Frame`, `match` on `NavItem`; `current` stays as an override | The comparison was repeated, slightly differently, in every layout file.               |
| `NavItem` `icon` (snippet), `title` (native tooltip)                                                                    | `icon` (an `IconSource`); the tooltip is automatic in a collapsed sidebar      | Icon props take components; no browser-drawn tooltips (conventions §1).                |
| `NavList` `footer`                                                                                                      | Content placed after the `NavList` in the sidebar                              | Fine print is not navigation and does not belong inside the landmark.                  |
| `label` on `NavList`, `Header`, `Footer`, `Page`, `CenteredPage`                                                        | `aria-label`, through rest props                                               | These named a landmark and were never visible. `label` means a control's visible name. |
| `Header` `subtitle`                                                                                                     | `description`                                                                  | Shared vocabulary.                                                                     |
| `Footer` `end`                                                                                                          | `trailing`                                                                     | Shared vocabulary.                                                                     |
| `Page` `flow`                                                                                                           | `scroll="page"`                                                                | It chooses between two scrolling behaviors; an enumeration says which.                 |
| `CenteredPage` `width` (`xs` to `lg`)                                                                                   | `size` (`sm`, `md`, `lg`)                                                      | Shared vocabulary; widths become tokens.                                               |
| `SidebarPage` `nav` snippet with `{ navCollapsed, toggleNav }`                                                          | `sidebar` snippet with `{ collapsed, inDrawer, close }`, plus `SidebarToggle`  | The pane is the sidebar; the toggle is a component, not boilerplate.                   |
| `SidebarPage` `navSize`, `navInitial`, `navMin`, `navMax`, `navCompact`, `resizeLabel`, `toggleNav()`, `navCollapsed()` | `collapsed` (bindable) and width tokens                                        | No drag resizing in the default scaffolds (D5). State over methods (conventions §4).   |
| `SidebarPage` `navLabel`, `mainLabel`                                                                                   | Labels from config; `aria-label` to override                                   | Built-in strings come from config.                                                     |
| `ListDetail` `size`, `initial`, `min`, `max`, `collapsible`, `resizeLabel`                                              | A width token                                                                  | No drag resizing in the default scaffolds (D5).                                        |
| `ListDetail` `listLabel`, `detailLabel`                                                                                 | `listTitle`, `detailTitle`                                                     | They are now visible headings, which also name the panes.                              |

## Decisions

- **The composition model stays.** Frame, bars, one scaffold per route,
  nesting through `bare`. It was the outcome of real use in v0 and nothing
  in v1 argues against it.
- **Fixed regions, token widths, no dragging.** v0 built `SidebarPage` and
  `ListDetail` on the resizable split. Under D5 the default scaffolds do
  not resize; a project that wants it waits for core's `SplitPane` and the
  later enhancement here.
- **The sidebar still never disappears on a large screen.** It collapses
  to an icon rail, as in v0. On a compact viewport it
  becomes a core `Drawer` (D4).
- **Small-screen layout is in the server's markup.** Scaffolds choose their
  compact arrangement with CSS for the first paint and hand over to script
  after hydration, so a phone never flashes the desktop layout. It relies on
  core's compact breakpoint existing in CSS (N1).
- **Navigation learns the current page from one value.** The project gives
  `Frame` the current path; items compare their `href` against it. No
  router import, no per-item comparison in project code.
- **Landmarks are part of the scaffolds.** A page built from these pieces
  has a banner, navigation landmarks, exactly one main area, a footer and
  a skip link, without the project writing any of it.
- **One `NavList`, two orientations.** v0's `HeaderNav` and `NavList` were
  the same list on different axes.
- **Three additions, each replacing repeated project code**: `PageHeader`
  (every page wrote its own title row), `NavGroup` (dividers and headings
  placed by hand) and `SidebarToggle` (a hand-built button with
  state-dependent classes in every layout file).
- **`Header` and `Footer` keep their names** (see LY1).

## Open questions

Component-level questions are in each spec. These are about the package.

| #   | Question                                                                                                                                                                                                                                    | Leaning                                                                                                                                |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| LY1 | With `PageHeader` here and `TileHeader` in core, should `Header` and `Footer` become `HeaderBar` and `FooterBar`?                                                                                                                           | Keep `Header` and `Footer`. They were renamed _to_ this in v0 on purpose, and the three headers sit at three clearly different levels. |
| LY2 | Should `SidebarPage` and `ListDetailPage` get a `resizable` prop once core's `SplitPane` exists?                                                                                                                                            | Yes, as a later enhancement that is off by default. Not before `SplitPane` is built.                                                   |
| LY3 | A `SidebarToggle` in a `Header` that sits _above_ the `SidebarPage` (one bar on a phone instead of two) needs state shared through `Frame`, and the header cannot know at server render whether the route below has a sidebar. Worth doing? | In 1.x. For 1.0 the toggle lives inside the `SidebarPage`: in its compact bar, or in a `Header` or `PageHeader` placed inside it.      |
| LY4 | Does the parked `Hero` belong in this package at all, or in a separate marketing package?                                                                                                                                                   | Leave it parked. Nothing in the back-office use this package serves needs it.                                                          |
| LY5 | Should the package ship test helpers (`@privaty/ui-layouts/testing`), as core does?                                                                                                                                                         | Not in 1.0. There is no state here that is awkward to drive from a test.                                                               |
