# NavGroup

Status: Built (2026-12-08) · Tier 1.0 · Phase L2 · v0: new (dividers and headings
were placed by hand)

## Purpose

A labelled group of [`NavItem`](nav-item.md)s inside a
[`NavList`](nav-list.md): "Admin", "Reports". It gives a long sidebar
structure, for the eye and for assistive technology.

Use something else when:

| Need                                     | Use                                                                                   |
| ---------------------------------------- | ------------------------------------------------------------------------------------- |
| A plain line between items, with no name | Two `NavList`s with a core [`Divider`](../../core/components/divider.md) between them |
| A group that opens and closes            | Planned for 1.x; see Open questions                                                   |
| A dropdown in a header                   | Core [`Menu`](../../core/components/menu.md)                                          |

## Anatomy

| Part  | `data-ui`         | Element | Notes                                                 |
| ----- | ----------------- | ------- | ----------------------------------------------------- |
| Root  | `nav-group`       | `<li>`  | The target element. An entry of the surrounding list. |
| Label | `nav-group.label` | `<div>` | The group's name. Not interactive.                    |
| List  | `nav-group.list`  | `<ul>`  | Holds the group's items.                              |

## API

### Types

None.

### Props

Rest props go to the root.

| Prop       | Type                    | Default  | Notes                                    |
| ---------- | ----------------------- | -------- | ---------------------------------------- |
| `label`    | `string \| Snippet`     | required | The group's name, shown above its items. |
| `children` | `Snippet`               | required | The `NavItem`s.                          |
| `class`    | `ClassValue`            | —        | Root.                                    |
| `classes`  | parts: `label`, `list`  | —        |                                          |
| `ref`      | `HTMLLIElement \| null` | `null`   | Bindable.                                |

### Snippets

Only `children`, and `label` when given as a snippet.

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Vertical list.** The label sits above the group's items, small and
  muted, with extra space above it that separates the group from what
  comes before.
- **Collapsed sidebar.** The label is hidden from sight (it still names
  the group) and a thin line takes its place, so the groups remain
  visible on the icon rail. A group that is first in its list has no line:
  there is nothing above it to set it off from.
- **Horizontal list.** Not supported in 1.0: the label is not shown and
  the items render inline as if ungrouped, with a development warning.
  The group has no element there, so its rest props, `class` and `ref` go
  nowhere. The dropdown form is a planned enhancement.
- **Empty.** A group with no items is not displayed. It is in the
  document, hidden by a style.
- **Current.** The group itself is never current. The longest-match rule
  of the list applies across groups.
- **Nesting.** Groups do not nest in 1.0.

## Keyboard

None of its own. `Tab` moves through the items inside as through any
others; the label is not a stop.

## Accessibility

- The inner list is named by the label (`aria-labelledby`), so assistive
  technology announces the group's name on entering it.
- The label is not a heading. Navigation groups in the document's heading
  outline push the page's real headings down.
- In a collapsed sidebar the label is visually hidden, not removed, and
  the line is decorative.

## Forms

None.

## Styling hooks

**Attributes**: `data-ui` on every part; `data-collapsed` on the root in a
collapsed sidebar.

**Recipe** (`recipes.navGroup`): `base`; `parts.label`, `parts.list`.

**Component tokens**: none.

## Configuration

- Default props, labels and icons: none.

## Usage sketches

```svelte
<NavList aria-label="Back office">
  <NavItem href="/app" match="exact" icon={HomeIcon}>Overview</NavItem>

  <NavGroup label="Stock">
    <NavItem href="/app/inventory" icon={BoxesIcon}>Inventory</NavItem>
    <NavItem href="/app/deliveries" icon={TruckIcon}>Deliveries</NavItem>
  </NavGroup>

  <NavGroup label="Admin">
    <NavItem href="/app/users" icon={UsersIcon}>Users</NavItem>
  </NavGroup>
</NavList>
```

## Decisions

- **`label`, as on core's `MenuGroup` and option groups.** It names a
  group of items; `title` is for the heading of a surface.
- **A named list, not a heading.** The name is announced where it matters
  and the page's heading outline stays about the page.
- **Always labelled.** An unnamed separator needs no component.
- **Vertical only in 1.0.** The horizontal form is a dropdown, which
  waits for core's `Menu` and is listed as a planned enhancement in the
  [README](../README.md#planned-enhancements-to-10-components).
- **Not collapsible in 1.0.** Open and closed groups add state to persist
  and a second meaning of "collapsed" next to the sidebar's own.
- **An empty group is hidden by a style** (2026-12-08). Whether a group
  holds an item is known once its children have rendered, which on a
  server is after the group has written its label. `:has()` asks the page.
- **No default props.** The spec listed `defaults.NavGroup`, and the group
  has no prop a project would set once for all of them.

## Acceptance checklist

- [x] Renders the label above its items; the inner list is named by it.
- [x] Items inside take part in the list's current-item rule.
- [x] Collapsed sidebar: label visually hidden, separator line shown,
      group name still announced.
      Tested with the navigation context set by a fixture: the label is
      in the page and names the list. No reader was taken into a
      collapsed sidebar, which is `SidebarPage`'s, phase L3. In a list
      that is not collapsed VoiceOver says the group's list by its label
      ("list Admin 3 items") at an entry inside it.
- [x] In a horizontal list: items render inline and a development warning
      is shown.
- [x] An empty group renders nothing.
      Nothing that is seen: see [Decisions](#decisions).
- [x] `label` as a snippet works inline and as an attribute.

## Open questions

| #    | Question                                                                   | Leaning                                                                                           |
| ---- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| LY14 | Should groups be able to open and close, and hold a second level of items? | In 1.x, built on core's `Collapsible`, with the open groups as a bindable `expanded` on the list. |
