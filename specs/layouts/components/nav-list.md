# NavList

Status: Built (2026-12-08) · Tier 1.0 · Phase L2 · v0: `NavList` and `HeaderNav`,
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

Before the scroller the root holds a `<ul hidden>` with nothing in it. It
is where the list goes through its children a first time, to learn which
items there are; see [Decisions](#decisions). It is not a part and is not
styled.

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
  the list's orientation. Its keyboard behavior and edge marks are that
  component's and are not described again here
  ([foundations](../foundations.md#scrolling-and-clipping)). The list
  changes two things of it: a column keeps no room for a scrollbar it does
  not show, so the items of a collapsed sidebar stand in its middle, and a
  row shows no scrollbar at all, since its edge marks say that there is
  more.
- **Vertical.** Items stack and take the list's full width. In a
  [`SidebarPage`](sidebar-page.md) sidebar the list takes the height that
  is left and scrolls inside; content before and after it in the sidebar
  stays put.
- **Horizontal.** Items sit in a row at their natural width and never
  wrap. When they do not fit, the list scrolls sideways, and the
  `ScrollArea` has `shadows` on, so the edge that has more is marked.
- **The current item is in view.** It is scrolled into view when the list
  renders and when the current path changes, in a column as in a row, and
  stands clear of the edge mark. Only the list is scrolled for it, never
  the page.
- **Current item.** Decided per item from the current path
  ([navigation context](../foundations.md#navigation-context)); when
  several items match, the list marks only the most specific.
- **Collapsed sidebar.** Inside a collapsed `SidebarPage` sidebar the list
  is a column of icons; see [`NavItem`](nav-item.md).
- **Touch.** On a coarse pointer an item is as tall as the hit target
  itself, as a row of a core list is; a horizontal list scrolls with a
  swipe.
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
`recipes.navItem`; each item writes the list's variant and orientation on
its own root and is styled from there.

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
- **The list goes through its children twice** (2026-12-08). Which item is
  current depends on all of them, and a server writes an item before the
  ones after it exist. So the children are rendered once in a hidden list,
  where an item only says what it is and draws nothing, and once more
  where they are seen. The server's markup has the right item current,
  with no script. A project's own component among the children is created
  twice as well, so it may depend on nothing that happens once.
- **Items that match equally are both current**, and an item with
  `current` set is left out of the comparison, whichever way it is set:
  the next best match is current beside it.
- **The current item is brought into view in a column too.** The spec
  said so for a row only. A sidebar with forty entries opened deep in a
  section showed none of them marked.
- **The item is taller under a finger; its hit area does not reach out.**
  Items stand two pixels apart, and hit areas that reach out of them would
  lie over each other.
- **The focus ring is drawn inside an item.** The list scrolls, so it
  clips what stands out of it.
- **The underline of a column is at its end side**, on a line the list
  draws there, as the line of a row is under it.
- **`data-size` is there only when `size` is set**, as the attributes
  said. Without it the items take the size of the density around them.

## Acceptance checklist

- [x] Renders a navigation landmark with a list of items.
      NVDA, with Chromium and with Firefox, says the landmark by its name,
      "list with 7 items" and the entry as the focus comes into the list of
      a header, with "current page" for the entry of the page and none of
      it for the next. VoiceOver was taken to an entry that is a button,
      the one kind the `Tab` of macOS stops at: it says the list of the
      entry's group by its name, with its count.
- [x] Vertical by default; horizontal by default inside a `Header`;
      `orientation` overrides both.
- [ ] In a sidebar, the list scrolls and content after it stays at the
      bottom.
      A list in a column with a height scrolls inside it, which is
      tested. The sidebar is `SidebarPage`'s, phase L3.
- [x] A horizontal list that does not fit scrolls sideways inside a core
      `ScrollArea` with its edge marks, and brings the current item into
      view.
- [x] Only the most specific matching item is current.
      In a browser and in a server's markup.
- [x] `currentPath` on the list overrides the frame's.
- [x] Both variants render in both orientations, light and dark.
- [x] Every item is a tab stop; focus scrolls an item into view.
      The scrolling is the browser's, looked at in the playground in the
      three browsers.
- [x] Two unnamed navigation landmarks warn in development.
      Two with one name as well.
- [x] Items meet the hit target minimum on a coarse pointer.
      The class is tested. Safari in the simulator measures an entry of
      a header's list at 44 points, scrolls the row with a finger while
      the page stays where it is, and follows an entry by a tap.

## Open questions

| #    | Question                                                                                     | Leaning                                                                        |
| ---- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| LY11 | Should a horizontal list fold items that do not fit into a "More" menu instead of scrolling? | As an option in 1.x, once core's `Menu` is built. Scrolling stays the default. |
