# NavItem

Status: Built (2026-12-08) · Tier 1.0 · Phase L2 · v0: `NavItem`, reworked

## Purpose

One entry in a [`NavList`](nav-list.md): a destination (a link) or, less
often, an action (a button). It knows whether it is the page the user is
on and shows it.

Use something else when:

| Need                                         | Use                                          |
| -------------------------------------------- | -------------------------------------------- |
| A link in running text or a button-like link | Core [`Link`](../../core/components/link.md) |
| An item in a dropdown                        | Core `MenuItem`                              |
| A heading over a set of items                | [`NavGroup`](nav-group.md)                   |

## Anatomy

| Part     | `data-ui`           | Element                                                                             | Notes                                              |
| -------- | ------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------- |
| Root     | `nav-item`          | `<li>`                                                                              | Takes `class`.                                     |
| Link     | `nav-item.link`     | `<a>`, or `<button>` without `href`                                                 | The target element.                                |
| Icon     | `nav-item.icon`     | wrapper                                                                             | Decorative.                                        |
| Label    | `nav-item.label`    | `<span>`; a core [`Truncate`](../../core/components/truncate.md) in a vertical list | The `children`. A `<span>` in a collapsed sidebar. |
| Trailing | `nav-item.trailing` | `<span>`                                                                            | Only with the `trailing` snippet.                  |

## API

### Types

```ts
type NavItemMatch = "prefix" | "exact";
```

### Props

Rest props go to the link (`<a>` or `<button>`).

| Prop       | Type                                             | Default    | Notes                                                                                                       |
| ---------- | ------------------------------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------- |
| `href`     | `string`                                         | —          | Where it goes. Without it the item is a button and needs `onclick`.                                         |
| `match`    | `NavItemMatch`                                   | `"prefix"` | How `href` is compared with the current path. See [navigation context](../foundations.md#the-current-path). |
| `current`  | `boolean`                                        | computed   | Overrides the comparison, in either direction.                                                              |
| `icon`     | `IconSource`                                     | —          | Leading icon. What remains visible in a collapsed sidebar.                                                  |
| `disabled` | `boolean`                                        | `false`    |                                                                                                             |
| `children` | `Snippet`                                        | required   | The label.                                                                                                  |
| `class`    | `ClassValue`                                     | —          | Root.                                                                                                       |
| `classes`  | parts: `link`, `icon`, `label`, `trailing`       | —          |                                                                                                             |
| `ref`      | `HTMLAnchorElement \| HTMLButtonElement \| null` | `null`     | Bindable. The link.                                                                                         |

### Snippets

| Snippet    | Argument | Notes                                             |
| ---------- | -------- | ------------------------------------------------- |
| `children` | —        | Required. The label.                              |
| `trailing` | —        | Optional. A count or badge at the end of the row. |

### Callbacks

None of its own. Native handlers pass through to the link; `onclick` is
how a button item acts.

### Exported methods

None.

## Behavior

- **Link or button.** With `href` it is a plain anchor and navigation is
  whatever the project's router does with anchors. Without `href` it is a
  `<button type="button">`.
- **Current.** Decided as described in the
  [navigation context](../foundations.md#the-current-path). The current
  item is styled by the list's variant and is not disabled: activating it
  navigates to the same place again.
- **Layout.** Icon, label, trailing content, in a row. In a vertical list
  the item fills the width and is aligned to the start; in a horizontal
  list it is as wide as its content.
- **Label.** Does not wrap. In a vertical list the label is a core
  `Truncate`: a label too long for the sidebar is cut, and the full text
  is shown for the pointer and for keyboard focus on the item. The item's
  link is the element the `Truncate` borrows, so the label adds no tab
  stop. A finger gets no full text: a tap on the label follows the link.
- **Collapsed sidebar.** The item shows only its icon, centered. The label
  stays in the markup for assistive technology and is shown as a tooltip
  at the right of the item on hover and keyboard focus; a disabled item
  shows none. Trailing content is hidden. An item with no icon shows the
  first character of its label instead, in upper case, and warns in
  development.
- **In the sidebar drawer** (compact viewport), activating an item closes
  the drawer.
- **Disabled.** Dimmed and not activatable. A disabled link keeps its
  place in the reading order and is skipped by `Tab`.
- **Touch.** On a coarse pointer the item itself is at least 44 px tall.

## Keyboard

| Key                | Action                                     |
| ------------------ | ------------------------------------------ |
| `Enter`            | Follows the link, or activates the button. |
| `Space`            | Activates the button form.                 |
| `Tab`, `Shift+Tab` | Moves to the next or previous item.        |
| `Escape`           | Hides the tooltip in a collapsed sidebar.  |

## Accessibility

- A list item containing a link or a button; no extra role.
- The accessible name is the label, in every state including collapsed.
  Icons are hidden from assistive technology.
- `aria-current="page"` when the item's `href` is exactly the current
  path. `aria-current="true"` when it is current by a longer path (a page
  inside this section) or through the `current` prop on a button item.
- The collapsed tooltip repeats the name. It is for the eye alone: hidden
  from assistive technology, and the link is not described by it.
- A disabled link is rendered as core's `Link` renders one: without
  `href`, with `aria-disabled="true"`.
- The current item is distinguished by more than color: the wash or line
  of the variant, and a heavier weight.
- Development warnings: no `href` and no `onclick`; a root `href` with
  `match="prefix"`; no icon in a collapsed sidebar.

## Forms

None. The button form is `type="button"` and never submits.

## Styling hooks

**Attributes**: `data-ui` on every part. On the root: `data-orientation`
and `data-variant` (the list's), `data-current` (present when current),
`data-collapsed` (present in a collapsed sidebar), `data-initial` (present
where the first character stands in for an icon). On the link:
`aria-current`, `aria-disabled`.

**Recipe** (`recipes.navItem`): `base`; `parts.link`, `parts.icon`,
`parts.label`, `parts.trailing`. The link applies core's shared
`pressable` recipe first. Variant and orientation are read from the
attributes of the item's own root, and the size from the list's size
scope, so there are no axes here.

**Component tokens**: `--ui-nav-item-radius`, `--ui-nav-item-padding`,
`--ui-nav-item-line` (how thick the line of the `underline` variant is).
Height comes from the current control size.

## Configuration

- `defaults.NavItem` — default props (`match`).
- Labels and icons: none.

## Usage sketches

```svelte
<NavItem href="/app/inventory" icon={BoxesIcon}>Inventory</NavItem>

<NavItem href="/app" match="exact" icon={HomeIcon}>Overview</NavItem>

<!-- A count at the end -->
<NavItem href="/app/orders" icon={PackageIcon}>
  Orders
  {#snippet trailing()}<Badge>{pending}</Badge>{/snippet}
</NavItem>

<!-- An action, not a destination -->
<NavItem icon={LogOutIcon} onclick={signOut}>Sign out</NavItem>
```

## Decisions

- **It works out `current` itself.** v0 took a boolean the project had to
  compute for every item; the three layout files in the playground each
  did it differently.
- **`aria-current` distinguishes the page from its section.** `page`
  claims the link is the page being shown; for an ancestor section that
  is not true.
- **`icon` is a component.** v0 took a snippet, so each item sized its
  own icon. Icon props take an `IconSource` everywhere
  ([conventions §5](../../conventions.md#5-content-and-snippets)).
- **The collapsed tooltip is automatic and the library's own.** v0 asked
  for a `title` attribute on every item, which is a browser-drawn tooltip
  and does not appear on keyboard focus.
- **Its own element and recipe.** v0 wrapped `Button` and `Link` and
  overrode their padding and alignment with `class`; the shared
  `pressable` recipe gives the same interaction without the overrides.
- **A list item is the root.** The list semantics need it; `class` goes
  there and rest props go to the link, per the
  [element contract](../../conventions.md#6-the-element-contract).
- **No nested items in 1.0.** A second level is a planned enhancement of
  [`NavGroup`](nav-group.md).
- **The item says on its own root what it is styled by** (2026-12-08).
  The spec had the item's styles read the list's attributes. A selector
  that reaches up from a part to an ancestor reaches into whatever else
  stands between them, which the styling rules keep to a part's own root.
- **The first character is the label's own, shown by a style** (LY12, as
  leaned). The label is one element in every state: where it stands in for
  an icon its text has no size and its first letter has one. Nothing reads
  the label's text to cut a character off, so a label that is a snippet
  works, and assistive technology has the whole label still.
- **The collapsed tooltip is core's `tooltip` attachment**, with its text
  read from the label in the page, since the label is a snippet. It is at
  the right: core's placements name no logical side. A disabled item shows
  none, as nothing presses it.
- **`aria-current="true"` for a section** (LY13, as leaned).
- **No full text of a clipped label for a finger.** The spec offered it on
  touch as `Truncate` does. Inside a link a tap is the link's: one that
  showed a bubble and went nowhere would be the worse of the two.
- **The root of the site is current at itself alone**, whichever way it is
  compared. The warning says that `match="exact"` is what was meant.

## Acceptance checklist

- [x] With `href` renders an anchor; without, a `type="button"` button.
- [x] Current by prefix, by exact match and through `current`; the right
      `aria-current` value in each case.
      NVDA says "current page" of the entry of the page.
- [x] Changing the current path updates the item without remounting.
- [x] Collapsed: icon only, label still the accessible name, tooltip on
      hover and focus, trailing hidden, first character when there is no
      icon.
      Tested with the navigation context set by a fixture, as
      `SidebarPage` will set it in phase L3.
- [x] Activating an item inside the sidebar drawer closes the drawer.
      The item calls what the context hands it, and a disabled one does
      not. Through a `SidebarPage` the drawer closes with
      `reason: "select"`, which is tested there.
- [ ] Disabled: not activatable, skipped by `Tab`, announced as disabled.
      The first two are tested, and the markup is that of core's disabled
      `Link`. No reader was taken to one: `Tab` passes over it.
- [x] A long label in a vertical list is cut by a core `Truncate` and
      available in full on hover and on keyboard focus of the item, with
      no extra tab stop.
      The hover is tested; the focus was looked at in the playground in
      the three browsers.
- [x] Rest props, native handlers and attachments reach the link; `ref`
      is the link; `class` is on the list item.
- [x] Hit area at least 44 px on a coarse pointer.
      The class is tested. Safari in the simulator measures an entry at 44
      points, and a tap on one goes to its page, where it is the current
      one.
- [x] Hover and pressed styles apply identically to the anchor and the
      button form.
      Both forms have the same classes.

## Open questions

| #    | Question                                                                                               | Leaning                                                                                        |
| ---- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| LY12 | In a collapsed sidebar, should an item without an icon show its first character, or be a warning only? | Show the character and warn in development. A blank row is worse than an approximate one.      |
| LY13 | Should a section match use `aria-current="true"`, or `"page"` like an exact match?                     | `"true"`. It is what the attribute's values mean, and screen readers announce both as current. |
