# Layouts foundations

Status: Built (2026-12-08) · Tier 1.0 · Phase L0 · v0: `layoutsTheme` and
the nav context, reworked

What every component in `@privaty/ui-layouts` shares. A component spec
states only what it adds.

## Contents

- [Landmarks](#landmarks)
- [The first paint on a small screen](#the-first-paint-on-a-small-screen)
- [Navigation context](#navigation-context)
- [Sizing in the frame](#sizing-in-the-frame)
- [Scrolling and clipping](#scrolling-and-clipping)
- [Tokens](#tokens)
- [Recipes](#recipes)
- [Labels and icons](#labels-and-icons)
- [Delivery](#delivery)

## Landmarks

A page built from these components has a complete set of landmarks without
the project adding any.

| Landmark     | Rendered by                                                                                                   | Name                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Banner       | `Header`                                                                                                      | None needed for the first; `aria-label` on any further one |
| Navigation   | Every `NavList`                                                                                               | `aria-label`, required when a page has more than one       |
| Main         | The scaffold that owns the content: `Page`, `CenteredPage`, `ListDetailPage`, and `SidebarPage` unless `bare` | None needed                                                |
| Content info | `Footer`                                                                                                      | None needed for the first; `aria-label` on any further one |

The sidebar of a `SidebarPage` is not a landmark of its own. The `NavList`
inside it is the landmark; wrapping it in a second one only adds a level
to step through.

Rules:

- **Exactly one main area.** A `SidebarPage` with `bare` renders no main
  landmark, because the scaffold placed inside it does. A `Page` with
  `bare` still does: its root wraps the project's own tiles. Two main
  landmarks on one page is a development warning.
- **The main area has an id**, taken from `Frame` (`mainId`, default
  `"main"`), and can receive focus from script. It is the target of the
  skip link `Frame` renders.
- **Landmark names are `aria-label`**, passed like any other attribute and
  forwarded to the landmark element. There is no `label` prop for them: in
  the shared vocabulary `label` is a control's visible name.
- A bar or main area that is a core `Tile` carries its landmark as a role
  on that tile ([README, N3](README.md#what-it-needs-from-core)).
- A second `Header` or `Footer` inside a section is not the page's banner
  or content info. Pass `role="region"` and an `aria-label`.

## The first paint on a small screen

Some scaffolds are arranged differently on a compact viewport: the sidebar
of a `SidebarPage` leaves the flow, a `ListDetailPage` shows one pane.
Core's rule is that server-rendered markup never depends on the viewport
([conventions §14](../conventions.md#14-server-rendering)), and
`getUiViewport` is `false` until hydration. Applied naively, a phone would
show the desktop layout until the script arrives.

So the layouts work in two steps:

1. **Before hydration, CSS decides.** The server renders the markup for
   both arrangements, and the stylesheet shows the right one using the
   compact breakpoint as a media condition. No script is involved, so the
   first paint is right on every device.
2. **After hydration, script takes over.** `getUiViewport().compact`
   decides. Content that exists for the other arrangement is removed, and
   behavior that needs script (opening a drawer, moving focus) starts
   working. Nothing moves on screen at the handover.

Consequences every component here follows:

- The compact arrangement must be expressible in CSS. Anything that needs
  script on a compact viewport (the sidebar drawer) is closed on first
  paint, so its absence before hydration is not visible.
- A control that only works after hydration (the sidebar toggle on a
  phone) is rendered from the start and is inert until then, so the bar it
  sits in does not change size.
- The CSS condition and `getUiViewport` use the same width: both come
  from core's theme breakpoint, through the `max-ui-compact:` and
  `ui-compact:` variants and through script that reads the same value
  ([core tokens](../core/foundations/tokens.md#breakpoint)).
- Layout that depends only on how much room a component has (a header
  wrapping its middle content, a page header stacking its actions) uses
  the component's own container width, not the viewport
  ([conventions §11](../conventions.md#11-responsive-and-touch)).

## Navigation context

How navigation items learn which page is current, and how they adapt to
where they are, without this package depending on a router.

### The current path

- The project passes the current path once: `currentPath` on
  [`Frame`](components/frame.md). In SvelteKit that is
  `page.url.pathname`.
- A [`NavList`](components/nav-list.md) may be given its own `currentPath`,
  which applies to its items instead. This also makes a `NavList` usable
  with no `Frame` at all.
- Each [`NavItem`](components/nav-item.md) with an `href` compares it with
  the current path, by its `match` prop:

  | `match`              | Current when                                                                                              |
  | -------------------- | --------------------------------------------------------------------------------------------------------- |
  | `"prefix"` (default) | The path is the `href`, or continues it at a segment boundary: `/app` matches `/app/stock`, not `/apple`. |
  | `"exact"`            | The path is the `href`.                                                                                   |

- Query strings and fragments are ignored on both sides. A trailing slash
  makes no difference.
- **The most specific item wins.** When several items of one `NavList`
  match, only the one with the longest `href` is current. An "Overview"
  item at `/app` and an "Inventory" item at `/app/inventory` do not both
  light up. Two items with one `href` are both current, and an item whose
  `current` prop is set stays out of the comparison.
- An `href` that is the site root matches only by `"exact"`; with
  `"prefix"` it would match every page. Development warning when a root
  `href` is left on `"prefix"`.
- An `href` to another origin never matches.
- An explicit `current` prop on an item overrides the comparison in either
  direction. Items without `href` are current only through that prop.
- With no `currentPath` anywhere, nothing is current unless an item says
  so.

### What else the context carries

| Value                      | Set by                                                                     | Read by                                                      |
| -------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `currentPath`              | `Frame`, `NavList`                                                         | `NavItem`                                                    |
| `orientation`              | `NavList` (its prop, else `horizontal` inside a `Header`, else `vertical`) | `NavItem`, `NavGroup`                                        |
| `collapsed`                | `SidebarPage`, for its sidebar only                                        | `NavItem`, `NavGroup` (icon-only items, hidden group labels) |
| Closing the sidebar drawer | `SidebarPage`                                                              | `NavItem` (activating an item closes the drawer)             |

### `getNavContext`

```ts
function getNavContext(): {
  readonly currentPath: string | undefined;
  readonly orientation: Orientation;
  readonly collapsed: boolean;
};
```

Public, for a project that writes its own navigation entry and wants it to
behave like a `NavItem`. Called during component initialization; the
properties are reactive. Outside any provider it returns no current path,
`"vertical"` and `false`.

There is no public setter. The providers are the components above.

## Sizing in the frame

- `Frame` is a column. Bars take their natural height; the scaffold takes
  the rest.
- Every scaffold fills the space it is given: the frame's remaining
  column, or a bounded container, or another scaffold's `bare` main area.
- A scaffold pins to that space and scrolls its content inside, so the
  bars stay in place. `Page` can instead grow with its content and let the
  page scroll ([`Page`](components/page.md)).
- Scaffolds add no canvas, no gutters and no outer padding of their own.
  The gap between a scaffold's tiles is the core token `--ui-gutter`.

## Scrolling and clipping

Core has a component for a region that scrolls
([`ScrollArea`](../core/components/scroll-area.md)) and one for text that
is cut and can still be read
([`Truncate`](../core/components/truncate.md)). This package uses them
where they fit and does not describe their behavior again.

| Where                                                                                                                                                              | What it is                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| The list of a `NavList`, in a sidebar and in a horizontal bar                                                                                                      | A core `ScrollArea` around the list; with `shadows` when horizontal ([`NavList`](components/nav-list.md)). |
| The label of a `NavItem` that is too long for a vertical list                                                                                                      | A core `Truncate` ([`NavItem`](components/nav-item.md)).                                                   |
| A scaffold surface that scrolls its content: the tile of a `Page`, the main area of a `SidebarPage`, the panes of a `ListDetailPage`, the root of a `CenteredPage` | A plain scrolling element: the surface itself scrolls. See below.                                          |
| A title in a bar that has no room (`Header`)                                                                                                                       | Plain clipping with an ellipsis and no tooltip; the title is not information the user loses.               |

The scaffold surfaces are not `ScrollArea`s on purpose. A `ScrollArea` is
an element of its own, and here the thing that scrolls is the tile or
the scaffold's root, which is also the landmark and the skip link's
target; a wrapper would put a second box between a surface and its
content in every scaffold. What that leaves to this package is small and
is stated once, here:

- **Scrollbars.** This package styles none. A scaffold surface shows the
  scrollbars every scrolling element gets from core's theme file.
- **Keyboard.** A surface that overflows and holds nothing focusable is a
  tab stop, so it can be scrolled with the keyboard; one that holds
  focusable content is not. This is the same rule core's `ScrollArea`
  follows, applied to an element that already has a role and a name (the
  main landmark, a named pane), so no extra name is needed. The one
  surface that has neither, the root of a `CenteredPage`, becomes a group
  named by its card when it is a tab stop
  ([`CenteredPage`](components/centered-page.md#accessibility)).
- **Scroll chaining.** Scrolling a surface to its end does not start
  scrolling the page behind it.

Both core components are in core 1.0
([README, N5](README.md#what-it-needs-from-core)).

## Tokens

Component tokens this package adds, following
[core's rules](../core/foundations/tokens.md#component-tokens). All
spacing and color come from core's global tokens. These are the ones that
set the dimensions of a layout; each spec lists its own, including a few
smaller ones not repeated here.

A dimension has no global token to default to, so each of these defaults
to the literal in the table. As core requires of every component token,
it is never declared: the recipe reads it with the default as its
fallback, and it only has a value where a project sets one.

| Token                                         | Default                                  | Meaning                                   |
| --------------------------------------------- | ---------------------------------------- | ----------------------------------------- |
| `--ui-sidebar-page-sidebar-width`             | `15rem`                                  | Width of the sidebar when expanded.       |
| `--ui-sidebar-page-rail-width`                | fits one control plus the tile's padding | Width of the sidebar when collapsed.      |
| `--ui-list-detail-page-list-width`            | `18rem`                                  | Width of the list pane.                   |
| `--ui-centered-page-width-sm` / `-md` / `-lg` | `20rem` / `24rem` / `32rem`              | Width of the card at each size.           |
| `--ui-centered-page-padding`                  | larger than `--ui-tile-padding`          | Inset of the centered card.               |
| `--ui-page-content-width`                     | none                                     | Maximum width of a page's content column. |

Density works as in core: the frame, bars and scaffolds read
`--ui-tile-padding`, `--ui-gutter` and the current control size, so a
compact region is compact here too.

## Recipes

One recipe per component, in the shape core defines
([recipes](../core/foundations/recipes.md)), under these keys: `frame`,
`header`, `footer`, `navList`, `navItem`, `navGroup`, `page`, `pageHeader`,
`sidebarPage`, `sidebarToggle`, `centeredPage`, `listDetailPage`. A
`SidebarToggle` is a core `IconButton`, and its recipe says only which
viewports show it and which of its two icons.

- Overridden and extended through `setUiConfig({ recipes })`, typed by
  extending core's `UiRecipes`.
- `navItem` applies core's shared `pressable` recipe first, so hover,
  pressed and focus behave like every other pressable thing.
- The package's recipes replace v0's `layoutsTheme` export.

## Labels and icons

Added to the shared config by declaration merging
([config](../core/foundations/config.md#other-packages)).

Labels, with English defaults; each spec lists its own:

| Group                   | Keys                                                                                           |
| ----------------------- | ---------------------------------------------------------------------------------------------- |
| `labels.sidebarPage`    | `sidebar` ("Navigation")                                                                       |
| `labels.sidebarToggle`  | `collapse` ("Collapse navigation"), `expand` ("Expand navigation"), `open` ("Open navigation") |
| `labels.pageHeader`     | `back` ("Back")                                                                                |
| `labels.listDetailPage` | `list` ("List"), `detail` ("Details"), `back` ("Back to list"), `empty` ("Nothing selected")   |

Icons added to `UiIcons`:

| Name      | Used for                                 |
| --------- | ---------------------------------------- |
| `sidebar` | The sidebar toggle on a large screen     |
| `menu`    | The sidebar toggle on a compact viewport |

`chevronLeft` (back controls) comes from core.

## Delivery

```css
@import "tailwindcss";
@import "@privaty/ui/theme.css";
@import "@privaty/ui-layouts/theme.css";
```

The package's stylesheet tells Tailwind to scan the package's recipe
classes. It declares no tokens: the component tokens above are read with
their defaults as fallbacks, and colors and themes are core's. The pattern
is confirmed with core
([README, N4](README.md#what-it-needs-from-core)).

## Decisions

- **CSS first, script second.** The alternative, waiting for hydration,
  shows a desktop layout on a phone for as long as the script takes.
  Guessing the device on the server would make server and client disagree.
- **Markup for the other arrangement is removed after hydration.** This
  is a recorded exception to
  [conventions §14](../conventions.md#14-server-rendering), which says that
  what depends on the viewport never changes server-rendered markup. The
  rule exists so that the first paint is right; here the first paint can
  only be right if the server sends both arrangements and CSS picks one.
  Keeping both for the life of the page would leave a second, hidden copy
  of the navigation in the document, so the copy that is not in use goes
  once script knows the viewport. Nothing visible changes when it does.
- **Core's `ScrollArea` and `Truncate` where they fit; plain scrolling
  for scaffold surfaces.** See
  [Scrolling and clipping](#scrolling-and-clipping).
- **`currentPath` is a string the project passes in.** v0 left the whole
  comparison to the project, and the playground's three layout files each
  did it differently (exact in two, prefix with a special case for home in
  one). A router adapter was the other option; it would tie the package to
  SvelteKit, which v0 deliberately avoided.
- **Longest match wins** instead of a per-item flag for index pages, so
  the common "Overview plus sections" list needs no configuration beyond
  the root.
- **The context is read-only from outside.** v0 exported a setter so
  anything could declare a compact navigation; in v1 the only compact
  navigation is a collapsed sidebar, and `SidebarPage` provides it.
- **Landmark names are `aria-label`**, as on core's `Popover`, instead of
  a `label` prop with a different meaning from every other `label`.
- **Only an address of this site has a path.** `href` and `currentPath`
  are compared where both begin with one `/`. An address with an origin,
  this site's own too, and a relative one never match by themselves: a
  server does not know its origin, and a relative address needs the page
  it is written on. `current` says it for those. Settled when building.
- **A landmark's role is written after the rest props, and read from
  them.** A role passed as `undefined` keeps the default, where a spread
  would take it away.
- **A scaffold surface is a tab stop through core's `scrollEdges`**, which
  core exports for it and which leaves a landmark its role. The package
  has no copy of the rule.
- **A row that takes another form for want of room measures itself**
  (`Header`, `PageHeader`): what it holds decides how much room it needs,
  and a container query compares with a fixed length. A container query
  at the compact width is the form until it has measured, a server's
  markup included.
- **Built in the phases that needed each piece.** Phase L1 brought the
  stylesheet, the recipes, labels and default props of `Frame`,
  `Header`, `Footer`, `Page`, `PageHeader` and `CenteredPage`, both
  icons, every label, the navigation context and the comparison of
  paths. Phases L2 and L3 brought the recipes and the default props of
  the navigation and of the responsive scaffolds.
- **`SidebarToggle` has a recipe** (built in L3). Which viewports show a
  toggle and which icon it shows there are classes, and a class a
  project may want to reach comes from a recipe.
- **The first paint rule, as built.** A scaffold renders both
  arrangements until its first effect has run, and what the other one
  holds is taken out of the page then. A style shows the one that fits
  from the start, so taking the other out moves nothing. The style and
  the script go by one token: core declares `--ui-compact-breakpoint`
  from `--breakpoint-ui-compact`.
- **The focus is handed on as the arrangement changes** (built in L3).
  A sidebar or a pane that holds the focus when a viewport takes it out
  of sight hands it to what took its place.

## Acceptance checklist

- [ ] A page composed of `Frame`, `Header`, a scaffold and `Footer` has a
      banner, one main area, a content info landmark and a working skip
      link, verified with a screen reader's landmark list.
      The roles, the one main area and the skip link are tested in three
      browsers and in a server's markup. VoiceOver and NVDA say the banner
      and the main area, with its name, as the focus enters them, and NVDA
      says the skip link and where it leads. NVDA says the navigation of a
      header as a landmark, by its name. The content info was heard by
      none, and a reader's list of landmarks is read by no check.
- [x] Two main landmarks warn in development.
- [x] On a compact viewport with scripting disabled, `SidebarPage` and
      `ListDetailPage` render their compact arrangement.
      Checked against the playground in three browsers, a deep link to a
      detail included; the classes that do it are held in a server's
      markup.
- [x] Hydration on a compact viewport causes no visible layout change and
      no hydration warning.
      Held by a look at the playground in three browsers, for every page
      of the layouts: no warning, and nothing moves from the first paint
      on.
- [x] The CSS switch and `getUiViewport` flip at the same width, including
      after the project overrides `--breakpoint-ui-compact`.
      A `SidebarPage` is compact for the style and for the script at 639
      pixels and for neither at 640. An override moves both: core's
      stylesheet declares the script's token from the style's, which
      core's tests hold.
- [x] Path matching: prefix at segment boundaries, exact, longest match
      wins, query and fragment ignored, trailing slash ignored, other
      origins never match, root on `"prefix"` warns.
- [x] `current` overrides the comparison both ways.
- [x] `getNavContext` is reactive and has the documented defaults outside
      a provider.
- [x] Every token in the table restyles its component when overridden on
      the root and on any ancestor, and the stylesheet declares none of
      them.
      Each token is tested overridden on an ancestor of its component,
      and the stylesheet is tested to declare none.
- [x] After hydration the arrangement that is not in use is no longer in
      the document, and removing it changes nothing on screen.
- [x] A scaffold surface that overflows and holds nothing focusable can be
      scrolled by keyboard; scrolling it to its end does not scroll the
      page.
      Held for `Page`, `CenteredPage`, the main area of a `SidebarPage`
      and the panes of a `ListDetailPage`: a tab stop, scrolled by a
      key, with `overscroll-behavior: contain`.
- [x] Recipes and labels are typed and overridable through `setUiConfig`.
- [x] The package imports nothing from forms or tables (lint).

## Open questions

| #   | Question                                                                                              | Leaning                                                                                                                    |
| --- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| LY7 | Should landmarks be native elements (`<main>`, `<header>`) around the tiles instead of roles on them? | Roles on the tiles. A wrapper element adds a box between the frame and the tile that every layout rule has to see through. |
