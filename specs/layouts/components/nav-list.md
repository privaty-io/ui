# NavList

Status: Approved · Tier 1.0 · Phase L2 · v0: `NavList` and `HeaderNav`,
merged

## Purpose

A list of places to go, as a navigation landmark. Vertical in a sidebar,
horizontal in a header or at the top of a page. It holds
[`NavItem`](nav-item.md)s, optionally in [`NavGroup`](nav-group.md)s.

Use something else when:

| Need                                                 | Use                                                                  |
| ---------------------------------------------------- | -------------------------------------------------------------------- |
| Switching panels on the same page, without a new URL | Core [`Tabs`](../../core/components/tabs.md)                         |
| A dropdown of actions                                | Core [`Menu`](../../core/components/menu.md)                         |
| The trail of pages above the current one             | Core `Breadcrumbs`                                                   |
| A list of records to pick from                       | Core `Listbox`, or rows in a [`ListDetailPage`](list-detail-page.md) |

Navigation between routes that should _look_ like tabs is this component
with `variant="underline"`, not `Tabs`.

## Anatomy

| Part     | `data-ui`           | Element                                                   | Notes                                  |
| -------- | ------------------- | --------------------------------------------------------- | -------------------------------------- |
| Root     | `nav-list`          | `<nav>`                                                   | The target element. The landmark.      |
| Scroller | `nav-list.scroller` | core [`ScrollArea`](../../core/components/scroll-area.md) | Holds the list. The part that scrolls. |
| List     | `nav-list.list`     | `<ul>`                                                    | Holds the items and groups.            |

## API

### Types

```ts
type NavListVariant = "ghost" | "underline";
```

`NavListVariant` is extendable through `NavListVariants`
([recipes](../../core/foundations/recipes.md#typing-an-extension)).

### Props

Rest props go to the `<nav>`. The props type extends the attributes of a
`<nav>` element.

| Prop          | Type                  | Default                                             | Notes                                                                                                      |
| ------------- | --------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `orientation` | `Orientation`         | `"horizontal"` inside a `Header`, else `"vertical"` |                                                                                                            |
| `variant`     | `NavListVariant`      | `"ghost"`                                           | How items look. See [Variants](#variants).                                                                 |
| `size`        | `Size`                | from density                                        | Height of the items.                                                                                       |
| `currentPath` | `string`              | from the `Frame`                                    | Overrides the frame's value for this list. See [navigation context](../foundations.md#navigation-context). |
| `children`    | `Snippet`             | required                                            | `NavItem`s and `NavGroup`s.                                                                                |
| `class`       | `ClassValue`          | —                                                   | Root.                                                                                                      |
| `classes`     | parts: `list`         | —                                                   |                                                                                                            |
| `ref`         | `HTMLElement \| null` | `null`                                              | Bindable.                                                                                                  |

### Snippets

Only `children`.

### Callbacks

None.

### Exported methods

None.

### Variants

| Variant     | Looks like                                                                        | Use for                                                             |
| ----------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `ghost`     | Items blend into the surface until hovered; the current one keeps the wash        | Sidebars and headers. The default.                                  |
| `underline` | A line marks the current item (under it when horizontal, beside it when vertical) | Sub-navigation at the top of a page: the routes of a settings area. |

## Behavior

- **Scrolling.** The list sits in a core `ScrollArea`, which scrolls along
  the list's orientation. Its scrollbars, keyboard behavior and edge marks
  are that component's and are not described again here
  ([foundations](../foundations.md#scrolling-and-clipping)).
- **Vertical.** Items stack and take the list's full width. In a
  [`SidebarPage`](sidebar-page.md) sidebar the list takes the height that
  is left and scrolls inside; content before and after it in the sidebar
  stays put.
- **Horizontal.** Items sit in a row at their natural width and never
  wrap. When they do not fit, the list scrolls sideways, and the
  `ScrollArea` has `shadows` on, so the edge that has more is marked. The
  current item is scrolled into view when the list renders and when the
  current path changes.
- **Current item.** Decided per item from the current path
  ([navigation context](../foundations.md#navigation-context)); when
  several items match, the list marks only the most specific.
- **Collapsed sidebar.** Inside a collapsed `SidebarPage` sidebar the list
  is a column of icons; see [`NavItem`](nav-item.md).
- **Touch.** Items meet the hit target minimum on coarse pointers; a
  horizontal list scrolls with a swipe.
- **Small screens.** No arrangement of its own. A sidebar's list moves
  into the drawer with the sidebar; a header's list scrolls sideways.

## Keyboard

A navigation list is a set of links, not a composite widget: every item is
its own tab stop and there are no arrow keys.

| Key                | Action                                          |
| ------------------ | ----------------------------------------------- |
| `Tab`, `Shift+Tab` | Next or previous item, then out of the list.    |
| `Enter`            | Follows the focused link.                       |
| `Enter`, `Space`   | Activates the focused item when it is a button. |

Focusing an item in a scrolled list scrolls it into view.

## Accessibility

- A navigation landmark containing a list, so assistive technology
  announces "navigation" and the number of items.
- The landmark's name is `aria-label` (or `aria-labelledby`). It is
  optional for a page's only navigation. Development warning when two
  navigation landmarks on a page have the same name or no name.
- The current item carries `aria-current` ([`NavItem`](nav-item.md)).
- The scroll area always holds focusable items, so it is never a tab stop
  of its own and needs no name: tabbing through the items scrolls it. Its
  edge marks are decorative.
- This is deliberately not the ARIA tabs pattern, even with
  `variant="underline"`: the items are links that load pages.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="nav-list"`, `data-orientation`,
`data-variant`, `data-size` when `size` is set.

**Recipe** (`recipes.navList`): `base`; `orientations.horizontal` /
`orientations.vertical`; `variants.ghost` / `variants.underline`;
`sizes.sm` / `md` / `lg`; `parts.scroller`, `parts.list`. The scroller's
own look is core's `scrollArea` recipe. Item styles are in
`recipes.navItem`, which reads the list's variant and orientation from the
attributes above.

**Component tokens**: `--ui-nav-list-gap` (space between items).

## Configuration

- `defaults.NavList` — default props (`variant`, `size`).
- Labels and icons: none.

## Usage sketches

```svelte
<!-- In a sidebar -->
<NavList aria-label="Back office">
  <NavItem href="/app" match="exact" icon={HomeIcon}>Overview</NavItem>
  <NavItem href="/app/inventory" icon={BoxesIcon}>Inventory</NavItem>
  <NavGroup label="Admin">
    <NavItem href="/app/users" icon={UsersIcon}>Users</NavItem>
  </NavGroup>
</NavList>
```

```svelte
<!-- Sub-navigation across a settings area -->
<NavList orientation="horizontal" variant="underline" aria-label="Settings">
  <NavItem href="/settings/profile">Profile</NavItem>
  <NavItem href="/settings/billing">Billing</NavItem>
</NavList>
```

## Decisions

- **One component for both axes.** v0 had `HeaderNav` for the horizontal
  case with the same items and semantics.
- **Orientation defaults from where it is.** A list in a header is
  horizontal without being told, so the common cases need no prop.
- **A real list inside the landmark.** v0 rendered items straight into the
  `<nav>`; a list gives the item count for free.
- **Links, not tabs.** Arrow-key navigation and tab roles promise that
  nothing navigates; these navigate.
- **Sideways scrolling instead of wrapping or folding** in 1.0. It needs
  no measuring and no script, so it is right in server-rendered markup
  (LY11).
- **A core `ScrollArea`, not its own scrolling.** The first draft
  described sideways scrolling with an edge fade, which is what core's
  component already is. `ScrollArea` is in core 1.0.
- **`footer` is gone.** v0 docked a line of fine print inside the
  landmark; it now goes after the list in the sidebar.
- **No `label` prop**; the landmark is named with `aria-label`
  ([foundations](../foundations.md#landmarks)).

## Acceptance checklist

- [ ] Renders a navigation landmark with a list of items.
- [ ] Vertical by default; horizontal by default inside a `Header`;
      `orientation` overrides both.
- [ ] In a sidebar, the list scrolls and content after it stays at the
      bottom.
- [ ] A horizontal list that does not fit scrolls sideways inside a core
      `ScrollArea` with its edge marks, and brings the current item into
      view.
- [ ] Only the most specific matching item is current.
- [ ] `currentPath` on the list overrides the frame's.
- [ ] Both variants render in both orientations, light and dark.
- [ ] Every item is a tab stop; focus scrolls an item into view.
- [ ] Two unnamed navigation landmarks warn in development.
- [ ] Items meet the hit target minimum on a coarse pointer.

## Open questions

| #    | Question                                                                                     | Leaning                                                                        |
| ---- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| LY11 | Should a horizontal list fold items that do not fit into a "More" menu instead of scrolling? | As an option in 1.x, once core's `Menu` is built. Scrolling stays the default. |
