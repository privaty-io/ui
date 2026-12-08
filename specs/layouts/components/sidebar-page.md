# SidebarPage

Status: Built (2026-12-08) · Tier 1.0 · Phase L3 · v0: `SidebarPage`,
rebuilt without the resizable split

## Purpose

A page with a sidebar beside its main content. The sidebar usually holds
a [`NavList`](nav-list.md). It is normally written in a layout file, so
the sidebar persists while the routes below it change.

The sidebar has three forms and is never simply gone:

| Where                   | Form                                                                    |
| ----------------------- | ----------------------------------------------------------------------- |
| Large screen, expanded  | A full-width column beside the content.                                 |
| Large screen, collapsed | A narrow rail of icons.                                                 |
| Compact viewport        | A core [`Drawer`](../../core/components/drawer.md), opened by a toggle. |

Use something else when:

| Need                                        | Use                                                                       |
| ------------------------------------------- | ------------------------------------------------------------------------- |
| No side navigation                          | [`Page`](page.md)                                                         |
| A list of records beside the chosen one     | [`ListDetailPage`](list-detail-page.md)                                   |
| A panel that slides over the page on demand | Core `Drawer`                                                             |
| A sidebar the user can drag to resize       | Not in the default scaffolds (D5); see [LY2](../README.md#open-questions) |

## Anatomy

| Part    | `data-ui`              | Element                              | Notes                                                                                                         |
| ------- | ---------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Root    | `sidebar-page`         | `<div>`                              | The target element. A row.                                                                                    |
| Sidebar | `sidebar-page.sidebar` | core `Tile`                          | A column holding the toggle and the content. Not on a compact viewport.                                       |
| Toggle  | `sidebar-page.toggle`  | [`SidebarToggle`](sidebar-toggle.md) | At the top of the sidebar. Only when `collapsible`.                                                           |
| Content | `sidebar-page.content` | `<div>`                              | The column the `sidebar` snippet is rendered in, in the sidebar and in the drawer (`data-in-drawer` there).   |
| Bar     | `sidebar-page.bar`     | core `Tile`                          | Compact viewport only, above the main area. Holds a toggle and the `bar` snippet. Unless `compactBar` is off. |
| Main    | `sidebar-page.main`    | core `Tile`; a `<div>` with `bare`   | Holds `children`. The main landmark, unless `bare`.                                                           |
| Drawer  | `sidebar-page.drawer`  | core `Drawer`                        | Compact viewport only. Holds the content while open. Its own parts keep core's names (`drawer.body`).         |

## API

### Types

```ts
type SidebarPageCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "close-button"
  | "swipe"
  | "select";
```

### Props

Rest props go to the root.

| Prop          | Type                                                           | Default  | Notes                                                                                                                      |
| ------------- | -------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------- |
| `collapsed`   | `boolean`                                                      | `false`  | Bindable. The sidebar is a rail. Applies on large screens only.                                                            |
| `collapsible` | `boolean`                                                      | `true`   | Whether the sidebar can collapse to a rail. Shows the built-in toggle.                                                     |
| `open`        | `boolean`                                                      | `false`  | Bindable. The sidebar drawer is open. Applies on a compact viewport only.                                                  |
| `side`        | `"left" \| "right"`                                            | `"left"` | Which edge the sidebar is on. The drawer opens from the same edge.                                                         |
| `compactBar`  | `boolean`                                                      | `true`   | On a compact viewport, shows a bar with the toggle above the main area. See [Behavior](#the-toggle-on-a-compact-viewport). |
| `bare`        | `boolean`                                                      | `false`  | No main tile: `children` are rendered straight into the main area, for another scaffold placed inside.                     |
| `children`    | `Snippet`                                                      | required | The main content.                                                                                                          |
| `class`       | `ClassValue`                                                   | —        | Root.                                                                                                                      |
| `classes`     | parts: `sidebar`, `toggle`, `content`, `bar`, `main`, `drawer` | —        |                                                                                                                            |
| `ref`         | `HTMLDivElement \| null`                                       | —        | Bindable.                                                                                                                  |

### Snippets

Each works inline or as an attribute.

| Snippet    | Argument                         | Notes                                                                                                                                                               |
| ---------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sidebar`  | `{ collapsed, inDrawer, close }` | Required. The sidebar's content. `collapsed`: it is a rail. `inDrawer`: it is being shown in the drawer. `close()` closes the drawer, and does nothing in the flow. |
| `children` | —                                | Required. The main content.                                                                                                                                         |
| `bar`      | —                                | Optional. Content of the compact bar after the toggle: a section name, a logo.                                                                                      |

### Callbacks

| Callback            | Arguments                                    | Notes                                                                                                    |
| ------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `oncollapsedchange` | `(collapsed, {})`                            | The user collapsed or expanded the sidebar. The detail is `SidebarPageCollapsedDetail`, an empty object. |
| `onopenchange`      | `(open, { reason: SidebarPageCloseReason })` | The user opened or closed the drawer.                                                                    |

### Exported methods

None. `collapsed` and `open` are state.

## Behavior

### On a large screen

- Sidebar and main area sit side by side, the canvas gutter between them,
  both the full height of the scaffold.
- The sidebar's width is `--ui-sidebar-page-sidebar-width`; collapsed, it
  is `--ui-sidebar-page-rail-width`. The change is a short transition from
  motion tokens; the main area takes whatever is left.
- **The sidebar is a column.** A `NavList` in it takes the remaining
  height and scrolls. Content before the list stays at the top; content
  after it stays at the bottom (a signed-in line, a version).
- **Collapsing.** The built-in toggle sits at the top of the sidebar: at
  the end of the row while expanded, centered on the rail. Collapsed,
  navigation items show icons only and group labels become separators
  ([`NavItem`](nav-item.md), [`NavGroup`](nav-group.md)). The `sidebar`
  snippet receives `collapsed` so other content can adapt or hide.
- With `collapsible={false}` there is no toggle and `collapsed` is
  ignored.
- The main area scrolls its own content; the sidebar never scrolls with
  it.

### On a compact viewport

- The sidebar leaves the flow and the main area takes the full width.
- The sidebar's content is shown in a `Drawer` on the same `side`, always
  in its expanded form (`collapsed` is `false`, `inDrawer` is `true`).
- The drawer closes on `Escape`, a press on the backdrop, its close
  button, a swipe toward its edge, and when a `NavItem` inside it is
  activated (`reason: "select"`).
- `collapsed` is kept untouched, so the rail preference survives a visit
  to a small screen.
- If the viewport stops being compact while the drawer is open, the drawer
  closes and the sidebar returns to the flow. `open` is written to
  `false`, and `onopenchange` is not called: the user closed nothing.
- **The focus goes with the sidebar** as the arrangement changes. From
  the drawer it goes to the sidebar in the flow, at the entry of the
  page, else at its toggle. From the sidebar in the flow it goes to the
  toggle a compact viewport shows. Focus that was elsewhere stays there.
- The drawer's body scrolls as a whole, and the content column is at
  least as tall as it: what follows a short list stands at the bottom
  there too.

### The toggle on a compact viewport

The sidebar is out of sight, so a toggle has to be within reach in the
main area. Two ways:

- **The compact bar** (default). A slim tile above the main area holding
  a [`SidebarToggle`](sidebar-toggle.md) and the `bar` snippet.
- **A toggle of your own.** Place a `SidebarToggle` anywhere inside the
  `SidebarPage` (in a [`Header`](header.md) or
  [`PageHeader`](page-header.md) in the main area) and set
  `compactBar={false}`.

With `compactBar={false}` and no `SidebarToggle` inside, the navigation is
unreachable on a small screen: development warning.

### First paint

Follows [the first paint rule](../foundations.md#the-first-paint-on-a-small-screen):
the server renders the sidebar inline and the compact bar; CSS shows the
one that fits the viewport. After hydration the sidebar's content exists
in exactly one place: inline, or in the drawer while it is open. The
drawer is closed on first paint, and a toggle does nothing until
hydration: it is a button without a script, with no disabled mark.

`collapsed` is ordinary state, so a project that stores it (a cookie read
on the server) gets the right width in the server's markup.

### Nesting

With `bare`, the main area has no tile and no landmark; the scaffold
rendered inside (a `Page`, a `ListDetailPage`) brings both. Without
`bare`, the main area is a scrolling tile, as a `Page` would be.

## Keyboard

| Where  | Key                | Action                                                                     |
| ------ | ------------------ | -------------------------------------------------------------------------- |
| Toggle | `Enter`, `Space`   | Collapses or expands the sidebar; on a compact viewport, opens the drawer. |
| Drawer | `Escape`           | Closes it and returns focus to the toggle.                                 |
| Drawer | `Tab`, `Shift+Tab` | Cycles within the drawer.                                                  |

Tab order on a large screen follows the visual order: sidebar, then main
area (reversed for `side="right"`).

## Accessibility

- The main area has the main landmark role and the frame's `mainId`,
  unless `bare` ([foundations](../foundations.md#landmarks)).
- The sidebar is not a landmark; the `NavList` in it is.
- The drawer is a modal dialog named by `labels.sidebarPage.sidebar`.
  Focus moves into it on opening, to the current navigation item if there
  is one, else to the first item; it returns to the toggle on closing.
- The toggle exposes `aria-expanded` and `aria-controls`
  ([`SidebarToggle`](sidebar-toggle.md)).
- Collapsing does not move focus, and does not remove anything from the
  accessibility tree: item labels are still read on the rail.
- The sidebar that CSS hides before hydration is hidden from assistive
  technology too.
- With reduced motion the width change is instant.
- The drawer has no visible title. It is named by `aria-label`.
- A toggle takes the focus as it is pressed. Safari gives the focus to
  nothing for a press on a button, and the drawer gives it back to what
  had it.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="sidebar-page"`, `data-collapsed`
(when collapsed), `data-side`, `data-bare` (when `bare`). On the content
column: `data-in-drawer` (in the drawer). On the main area: `data-bare`.

**Recipe** (`recipes.sidebarPage`): `base` (the row); `sides.left` /
`sides.right`, both empty, since the side is the order the parts are
written in; `parts.sidebar`, `parts.toggle`, `parts.content`,
`parts.bar`, `parts.main`, `parts.drawer`. Surfaces are core's `tile`
recipe; the drawer is core's.

**Component tokens**: `--ui-sidebar-page-sidebar-width` (15rem),
`--ui-sidebar-page-rail-width` (a control, the tile's padding and its
border on both sides: what an icon-only entry needs).

## Configuration

- `defaults.SidebarPage` — default props (`collapsible`, `side`,
  `compactBar`).
- Labels: `labels.sidebarPage.sidebar` ("Navigation"), the drawer's name.
- Icons: none of its own (the toggle's are listed in its spec).

## Usage sketches

```svelte
<!-- A section layout: the sidebar persists across the routes below -->
<SidebarPage bind:collapsed>
  {#snippet sidebar({ collapsed })}
    <NavList aria-label="Back office">
      <NavItem href="/app/inventory" icon={BoxesIcon}>Inventory</NavItem>
      <NavItem href="/app/deliveries" icon={TruckIcon}>Deliveries</NavItem>
    </NavList>
    {#if !collapsed}
      <p class="text-ui-xs text-ui-muted">Signed in as Ada</p>
    {/if}
  {/snippet}

  {@render children()}
</SidebarPage>
```

```svelte
<!-- Bare main area, each route renders its own scaffold;
     the toggle lives in a header inside, so the compact bar is off -->
<SidebarPage bare compactBar={false} sidebar={appNav}>
  <Header title="Cellar Ops">
    {#snippet leading()}<SidebarToggle showOn="compact" />{/snippet}
  </Header>
  {@render children()}
</SidebarPage>
```

## Decisions

- **No resizable split.** v0 built this on `TileSplit` with a draggable
  gutter, a bindable pixel width and four size props. Under D5 the width
  is a token and the only change of width is collapsing.
- **`collapsed` is bindable state**, replacing v0's `navSize` comparison,
  the `toggleNav()` method and the `navCollapsed()` getter
  ([conventions §4](../../conventions.md#4-state-and-bindings): state over
  methods).
- **The sidebar collapses to a rail and never disappears** on a large
  screen. Carried over from v0.
- **A drawer on compact viewports** (D4). v0 had no small-screen behavior:
  the split simply got narrow.
- **`collapsed` and `open` are two states.** One is a lasting preference
  for large screens, the other a momentary state on small ones; folding
  them into one would need a different default per viewport, which the
  server cannot know.
- **The toggle lives inside the `SidebarPage`.** A toggle in a bar above
  it would have to exist in the server's markup before the server knows
  whether the route has a sidebar ([LY3](../README.md#open-questions)).
- **A built-in toggle and a compact bar by default.** v0 left the toggle
  to every project: a hand-built button with classes that depended on the
  collapsed state.
- **`sidebar`, not `nav`.** The pane is the sidebar; what goes in it is
  usually, not always, navigation.
- **The sidebar is not a landmark.** v0 rendered a tile labelled
  "Navigation" around a `<nav>`: two landmarks for one thing.
- **`inDrawer`, not `presentation`.** `Presentation` is a core type with
  other values.
- **The side is the order of the parts** (built). They are written in the
  order the keyboard goes through them, by a keyed `{#each}`, so the tab
  order follows the eye with no `order` in a style, and a change of
  `side` moves the elements and makes none again.
- **A content part** (built). The snippet is rendered in a column of its
  own, `sidebar-page.content`, in the sidebar and in the drawer. A
  `NavList` that is a child of it takes the height that is left. The
  spec had the sidebar itself as that column, which left the drawer
  without one.
- **The snippet is rendered inside a component that sets the navigation
  context** (built), once for the flow and once for the drawer: a
  `NavItem` in the drawer is never collapsed, and closes the drawer as it
  is activated. The snippet's own `close` reports `close-button`.
- **A viewport that grows writes `open` and reports nothing** (built).
  `open` would otherwise be `true` still, and the drawer would open by
  itself on the next visit to a small screen.
- **The focus is handed on as the arrangement changes** (built). Without
  it the focus was on the body after a tablet was turned with the drawer
  open. Chromium takes the focus from the sidebar the moment a style
  hides it, a frame before the viewport is known to have changed; that
  the focus fell that way is noted (`fallenFrom`), and it is handed on
  from the body then.
- **A navigation landmark in a part of the page that takes no input is
  not counted** by the warning of two landmarks with one name (built). A
  drawer that is leaving still holds the list the sidebar in the flow
  shows again, for the length of its transition.
- **What scrolls a `bare` main area is the scaffold inside it.** Without
  `bare` the main area is a tab stop while it overflows and holds nothing
  to stop at, as a `Page` is.

## Acceptance checklist

- [x] Large screen: sidebar and main side by side at the token widths;
      main scrolls independently.
- [x] A `NavList` in the sidebar scrolls; content after it stays at the
      bottom.
- [x] The built-in toggle collapses to the rail and expands; `collapsed`
      binds both ways; `oncollapsedchange` fires for user changes only.
- [x] Collapsed: icon-only items with tooltips, group labels as
      separators, snippet receives `collapsed`. The items and the snippet
      are tested through a `SidebarPage`; the tooltips and the
      separators in the tests of `NavItem` and `NavGroup`.
- [x] `collapsible={false}`: no toggle, never a rail.
- [x] Compact viewport: sidebar out of the flow, compact bar shown, toggle
      opens the drawer on the right `side`.
- [x] The drawer closes on every listed cause with the right reason, and
      when a navigation item is activated. A swipe is core's `Drawer`'s
      and is tested there; a finger drags the drawer away in the
      simulator.
- [x] Focus goes to the current item on opening and back to the toggle on
      closing.
      In the simulator too, where a finger opens the drawer, drags it
      away and follows an entry of it. NVDA says the sidebar's list as a
      navigation landmark by its name, with the count of its entries and
      "current page" for the entry of the page.
- [x] `compactBar={false}` with a `SidebarToggle` inside works; without
      one, a development warning.
- [x] Scripting disabled on a phone-sized viewport: compact arrangement,
      no sidebar squeezing the content. Checked against the playground in
      the three browsers; the test holds the two classes in the server's
      markup.
- [x] Hydration on a compact viewport: no layout change, no warning; the
      sidebar content is mounted once. Checked against the playground in
      the three browsers.
- [x] Growing the viewport with the drawer open closes it and restores
      the inline sidebar, with the focus in it.
- [x] `bare`: no main tile and no main landmark; a `Page` inside provides
      them.
- [x] `side="right"` mirrors the layout and the drawer.
- [x] No movement with reduced motion. The width changes in the time of a
      motion token, and in none where the tokens are zero; the setting
      itself is the theme's.

## Open questions

| #    | Question                                                                            | Leaning                                                                                                 |
| ---- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| LY17 | Should there be a keyboard shortcut for the toggle?                                 | Not built in. Application-wide shortcuts belong to the project; it can bind `collapsed` and add one.    |
| LY18 | Should a second sidebar on the opposite edge (v0's cut "rail" region) be supported? | Not in 1.0. A `SidebarPage` nested in another's `bare` main area with `side="right"` already allows it. |
| LY19 | On a large screen, should hovering the rail temporarily expand the sidebar?         | No. It is a hover-only feature with no touch or keyboard equivalent.                                    |
