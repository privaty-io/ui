# Menu

Status: Built (2026-12-03) · Tier 1.0 · Phase 4 · v0: new

## Purpose

A list of actions that opens from a button: row actions, an overflow menu,
a "New…" button with choices, view settings. Items can be plain actions,
links, checkable settings, or submenus.

The menu is a family of components, because the consumer authors its
structure (D2):

| Component          | What it is                               |
| ------------------ | ---------------------------------------- |
| `Menu`             | The trigger and the popup.               |
| `MenuItem`         | One action or link.                      |
| `MenuCheckboxItem` | An item that toggles on and off.         |
| `MenuRadioGroup`   | A group of items of which one is chosen. |
| `MenuRadioItem`    | One choice in a `MenuRadioGroup`.        |
| `MenuGroup`        | Items under a shared label.              |
| `MenuSeparator`    | A dividing line.                         |
| `MenuSubmenu`      | An item that opens a nested menu.        |

Use something else when:

| Need                                | Use                                                |
| ----------------------------------- | -------------------------------------------------- |
| Choosing a value for a form         | `Select`, `RadioGroup`                             |
| A panel with arbitrary content      | `Popover`                                          |
| A menu on right-click or long-press | `ContextMenu`                                      |
| A primary action plus alternatives  | `SplitButton`                                      |
| Site navigation                     | The navigation components in `@privaty/ui-layouts` |

## Anatomy

| Component                     | Part        | `data-ui`               | Element                       | Notes                                                                                                                                          |
| ----------------------------- | ----------- | ----------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `Menu`                        | Trigger     | —                       | the consumer's                | Rendered by the `trigger` snippet. Not wrapped.                                                                                                |
| `Menu`                        | Surface     | `menu`                  | `<div>`                       | The root and target element. Top layer. One element in both presentations: shown anchored, or as a bottom sheet with the sheet's chrome added. |
| `Menu`                        | List        | `menu.list`             | `<div>`                       | Has the menu role. Holds the items.                                                                                                            |
| `Menu`                        | Back        | `menu.back`             | `<button>`                    | Sheet presentation only, while a submenu is shown. Sits in the sheet's header.                                                                 |
| every kind of item            | Root        | `menu-item`             | `<div>`, or `<a>` with `href` | The target element of the item component.                                                                                                      |
| every kind of item            | Indicator   | `menu-item.indicator`   | icon                          | Checkbox and radio items only. Shows the checked state.                                                                                        |
| every kind of item            | Icon        | `menu-item.icon`        | wrapper                       | The `icon`. Decorative.                                                                                                                        |
| every kind of item            | Label       | `menu-item.label`       | `<span>`                      | The `children` (for `MenuSubmenu`: the `label`).                                                                                               |
| every kind of item            | Description | `menu-item.description` | `<span>`                      | Only when `description` is given.                                                                                                              |
| every kind of item            | Shortcut    | `menu-item.shortcut`    | `<span>`                      | Only when `shortcut` is given.                                                                                                                 |
| every kind of item            | Trailing    | `menu-item.trailing`    | wrapper                       | Only when the `trailing` snippet is given.                                                                                                     |
| `MenuSubmenu`                 | Chevron     | `menu-item.chevron`     | icon                          | Decorative.                                                                                                                                    |
| `MenuSubmenu`                 | Surface     | `menu`                  | `<div>`                       | The nested menu. Same parts as the root menu's surface and list.                                                                               |
| `MenuGroup`, `MenuRadioGroup` | Root        | `menu-group`            | `<div>`                       |                                                                                                                                                |
| `MenuGroup`, `MenuRadioGroup` | Label       | `menu-group.label`      | `<div>`                       | Only when `label` is given.                                                                                                                    |
| `MenuSeparator`               | Root        | `menu-separator`        | `<div>`                       |                                                                                                                                                |

"Every kind of item" is `MenuItem`, `MenuCheckboxItem`, `MenuRadioItem` and
the row of a `MenuSubmenu`. They share one set of parts and one recipe and
are told apart by their role.

In the sheet presentation the backdrop, handle, heading and close button
are the [`Sheet`](./sheet.md)'s parts, named `sheet.*` and styled by the
shared `sheet` recipe
([presentation](../engines/presentation.md#what-changes-in-the-sheet-presentation)).
`Menu` has no parts of its own for them; only the back control is the
menu's.

As a sheet the element in the top layer is named `sheet` and has the dialog
role, and `menu` is a plain container inside the sheet's body, as in
[`Popover`](./popover.md). `class` lands on the element named `menu` in
both presentations.

A row with neither a mark nor an icon renders an empty indicator while
another row of its list has one, so the labels of a list start on one
line.

## API

### Types

```ts
type MenuCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "select"
  | "swipe";

type MenuItemTone = "neutral" | "critical";
```

### `Menu`

Rest props go to the surface. The props type extends
`HTMLAttributes<HTMLDivElement>`, minus `title` (redefined: ours names the
menu, it is not the HTML tooltip attribute). `aria-label` and
`aria-labelledby` are the exception: they name the list, and as a sheet
the dialog.

**From the overlay contract**, with these defaults: `open` (bindable,
`false`), `placement` (`"bottom-start"`), `offset`, `flip`, `shift`,
`viewportPadding`, `matchAnchorWidth` (`false`), `presentation`
(`"auto"`), `closeOnEscape`, `closeOnOutsidePress`, `closeOnFocusOut`
(`true`), `closeOnSelect` (`true`), `keepMounted`.

| Prop      | Type                                | Default | Notes                                                                                                                                      |
| --------- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `anchor`  | `HTMLElement \| AnchorRect \| null` | —       | What to attach to when there is no `trigger`, as on [`Popover`](./popover.md).                                                             |
| `title`   | `string \| Snippet`                 | —       | Names the menu. Shown only in the sheet presentation, as the sheet's heading (`sheet.title`). Without it the menu is named by its trigger. |
| `class`   | `ClassValue`                        | —       | Surface.                                                                                                                                   |
| `classes` | parts: `list`, `back`               | —       |                                                                                                                                            |
| `ref`     | `HTMLDivElement \| null`            | `null`  | Bindable. The surface.                                                                                                                     |

| Snippet    | Argument          | Notes                                                                                             |
| ---------- | ----------------- | ------------------------------------------------------------------------------------------------- |
| `trigger`  | `{ props, open }` | The [trigger contract](../../conventions.md#the-trigger-snippet). Optional when `anchor` is used. |
| `children` | —                 | Required. The item components.                                                                    |

| Callback       | Arguments                             | Notes                     |
| -------------- | ------------------------------------- | ------------------------- |
| `onopenchange` | `(open, { reason: MenuCloseReason })` | User-caused changes only. |

### `MenuItem`

Rest props go to the item element. Native handlers pass through;
activation is handled with `onclick`, which fires for pointer and keyboard
activation alike.

| Prop            | Type                                                          | Default          | Notes                                                                                                   |
| --------------- | ------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------- |
| `children`      | `Snippet`                                                     | required         | The label.                                                                                              |
| `icon`          | `IconSource`                                                  | —                | Leading icon.                                                                                           |
| `description`   | `string \| Snippet`                                           | —                | A second, muted line.                                                                                   |
| `shortcut`      | `string`                                                      | —                | A keyboard shortcut shown at the end of the row ("⌘K"). A hint only; it binds no key.                   |
| `tone`          | `MenuItemTone`                                                | `"neutral"`      | `critical` for destructive actions.                                                                     |
| `disabled`      | `boolean`                                                     | `false`          | Skipped by the keyboard, cannot be activated, stays visible.                                            |
| `href`          | `string`                                                      | —                | Makes the item a link: an `<a>` with the menu item role. The attributes of a link pass through (below). |
| `closeOnSelect` | `boolean`                                                     | see below        | Whether activating this item closes the menu.                                                           |
| `textValue`     | `string`                                                      | the label's text | The text used for typeahead, when the label is not plain text.                                          |
| `class`         | `ClassValue`                                                  | —                | Item root.                                                                                              |
| `classes`       | parts: `icon`, `label`, `description`, `shortcut`, `trailing` | —                |                                                                                                         |
| `ref`           | `HTMLElement \| null`                                         | `null`           | Bindable.                                                                                               |

| Snippet    | Argument | Notes                                                 |
| ---------- | -------- | ----------------------------------------------------- |
| `trailing` | —        | Free content at the end of the row: a badge, a count. |

With `href` these go to the anchor: `target`, `rel`, `download`,
`hreflang`, `referrerpolicy`, `ping` and `type`.

`closeOnSelect` is taken from the item, else from the default props of the
item's kind in config, else from the menu.

### `MenuCheckboxItem`

As `MenuItem` without `href`, plus:

| Prop      | Type      | Default | Notes     |
| --------- | --------- | ------- | --------- |
| `checked` | `boolean` | `false` | Bindable. |

| Callback          | Arguments       | Notes                     |
| ----------------- | --------------- | ------------------------- |
| `oncheckedchange` | `(checked, {})` | User-caused changes only. |

`classes` also has `indicator`.

### `MenuRadioGroup` and `MenuRadioItem`

`MenuRadioGroup`, generic over the value type `V extends Key`:

| Prop       | Type                | Default  | Notes                                        |
| ---------- | ------------------- | -------- | -------------------------------------------- |
| `value`    | `V \| null`         | `null`   | Bindable. The `value` of the chosen item.    |
| `label`    | `string \| Snippet` | —        | A visible group label; also names the group. |
| `children` | `Snippet`           | required | `MenuRadioItem`s.                            |
| `class`    | `ClassValue`        | —        |                                              |
| `classes`  | parts: `label`      | —        |                                              |

| Callback        | Arguments     | Notes                     |
| --------------- | ------------- | ------------------------- |
| `onvaluechange` | `(value, {})` | User-caused changes only. |

Rest props go to the group's root. `ref` (`HTMLDivElement | null`,
bindable) is the root.

`MenuRadioItem`: as `MenuItem` without `href`, plus `value: V` (required),
which identifies the item within its group. `classes` also has
`indicator`.

### `MenuGroup`

| Prop       | Type                     | Default  | Notes                                                    |
| ---------- | ------------------------ | -------- | -------------------------------------------------------- |
| `label`    | `string \| Snippet`      | —        | Visible; names the group. Without it, pass `aria-label`. |
| `children` | `Snippet`                | required | Items.                                                   |
| `class`    | `ClassValue`             | —        |                                                          |
| `classes`  | parts: `label`           | —        |                                                          |
| `ref`      | `HTMLDivElement \| null` | `null`   | Bindable. The root.                                      |

Rest props go to the group's root.

### `MenuSeparator`

No props of its own beyond `class` and `ref` (`HTMLDivElement | null`,
bindable). Rest props go to the root.

### `MenuSubmenu`

| Prop          | Type                                                                                | Default          | Notes                                       |
| ------------- | ----------------------------------------------------------------------------------- | ---------------- | ------------------------------------------- |
| `label`       | `string \| Snippet`                                                                 | required         | The text of the row that opens the submenu. |
| `icon`        | `IconSource`                                                                        | —                |                                             |
| `description` | `string \| Snippet`                                                                 | —                |                                             |
| `disabled`    | `boolean`                                                                           | `false`          |                                             |
| `textValue`   | `string`                                                                            | the label's text |                                             |
| `open`        | `boolean`                                                                           | `false`          | Bindable.                                   |
| `children`    | `Snippet`                                                                           | required         | The submenu's items.                        |
| `class`       | `ClassValue`                                                                        | —                | The row.                                    |
| `classes`     | parts: `icon`, `label`, `description`, `chevron`, and `menu` for the nested surface | —                |                                             |
| `ref`         | `HTMLElement \| null`                                                               | `null`           | Bindable. The row.                          |

| Callback       | Arguments            | Notes                     |
| -------------- | -------------------- | ------------------------- |
| `onopenchange` | `(open, { reason })` | User-caused changes only. |

Rest props go to the row, `onclick` included: a press on the row opens the
submenu and runs it. Submenus nest to any depth; more than two levels is
discouraged.

### Exported methods

None, on any of the components.

## Behavior

### Opening and closing

- Activating the trigger toggles the menu. Focus moves to the first
  enabled item, or to the last when opened with `ArrowUp`
  ([focus scope](../engines/focus-scope.md#initial-focus)).
- It closes on `Escape`, on a press outside, when focus leaves it, when an
  item is activated, and through `open`. Each can be switched off with its
  `closeOn…` prop.
- Closing returns focus to the trigger, unless the user moved focus
  elsewhere.
- A menu with no items does not open (development warning).
- Item components used outside a `Menu` render nothing and warn in
  development.

### Items

- **Activation**: a click or tap, or `Enter` or `Space` on the focused
  item. Either way the item's `onclick` runs.
- After activation the whole chain of menus closes with reason `select`,
  unless `closeOnSelect` is `false` on the item, or on the menu and not
  overridden on the item.
- A **link item** (`href`) navigates as an ordinary link, including
  opening in a new tab with a modifier key or middle click. Keyboard
  activation follows the link.
- A **checkbox item** toggles `checked`. A **radio item** sets its
  group's `value` to its own; choosing the checked one changes nothing.
  Both then follow `closeOnSelect` like any item.
- A **disabled item** is dimmed, is skipped by arrow keys and typeahead,
  and does nothing when pressed. A disabled link item is not a link.
- Moving the pointer over an item makes it the focused item. Leaving the
  menu with the pointer leaves the last item focused.
- Items register in document order, including items added or removed
  while the menu is open. A menu is closed in server-rendered markup, so
  registration only ever happens in the browser and server markup does not
  depend on it.

### Submenus

- A submenu opens when its row is activated, on `ArrowRight`, and when
  the pointer rests on the row for a short moment.
- It opens to the side of its row (`right-start`, and `left-start` where
  text runs from right to left), flipping to the other side when there is
  no room, and is a child layer of its parent menu
  ([layers](../engines/layers.md#the-stack)). Its edge stands on the edge
  of its parent, and its first row is level with the row that opened it.
- Opened by keyboard, focus moves to its first enabled item. Opened by
  pointer, focus stays on the row until the pointer enters the submenu.
- It closes on `ArrowLeft` or `Escape` (focus returns to its row), and
  when the pointer settles on a different row of the parent. A press on
  the row of an open submenu leaves it open.
- Moving the pointer diagonally from the row toward the open submenu does
  not close it, even though the pointer crosses other rows on the way.
- Activating an item in a submenu closes the whole chain.

### Size and scrolling

- As wide as its content, between a minimum and a maximum width; labels
  that are too long are cut off with an ellipsis.
- Never taller than the room available; the menu scrolls, and the focused
  item is kept in view.
- Does not lock page scroll; the page stays interactive.

### Small screens and touch

On a compact viewport the menu is a bottom sheet
([presentation](../engines/presentation.md)):

- The same surface is shown as a sheet: it becomes the modal dialog and
  gains the sheet's chrome, and the list inside it keeps the menu role.
  The dialog and the menu are two different elements.
- Rows are at least 44 px tall. Shortcut hints are hidden.
- The heading is the `title`; without one the sheet has no heading.
- A submenu does not open a second sheet. Its items replace the sheet's
  content, the heading becomes the submenu's label, and a back control
  returns to the parent level. Closing the sheet closes every level.
- Entering a submenu moves focus to its first enabled item. The back
  control returns to the parent level and puts focus on the row the user
  came from.
- There is no hover: submenus open on tap.
- The sheet is modal and traps focus. Focus opens on the first enabled
  item; the keys for an attached keyboard are in the sheet table below.

## Keyboard

Follows the ARIA "menu button" and "menu" patterns. Focus moves to the
items (a roving tab stop); arrow keys wrap
([collection engine](../engines/collection.md#navigation)).

**Trigger focused, menu closed**

| Key                           | Action                                  |
| ----------------------------- | --------------------------------------- |
| `Enter`, `Space`, `ArrowDown` | Opens; focus on the first enabled item. |
| `ArrowUp`                     | Opens; focus on the last enabled item.  |

**Menu open**

| Key                    | Action                                                                                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ArrowDown`, `ArrowUp` | Next or previous enabled item. Wraps.                                                                                                                    |
| `Home`, `End`          | First or last enabled item.                                                                                                                              |
| Printable characters   | Typeahead: the next item whose text starts with what was typed.                                                                                          |
| `Enter`, `Space`       | Activates the focused item: runs it, follows its link, toggles it, or opens its submenu. `Space` is part of a typeahead string while one is being typed. |
| `ArrowRight`           | On a submenu row: opens the submenu and focuses its first item. Otherwise nothing.                                                                       |
| `ArrowLeft`            | In a submenu: closes it and focuses its row. In the root menu: nothing.                                                                                  |
| `Escape`               | Closes the current level. In the root menu, focus returns to the trigger.                                                                                |
| `Tab`, `Shift+Tab`     | Closes the whole chain and moves focus on from the trigger.                                                                                              |

**Sheet presentation**

| Key                                                                           | Action                                                                                                                        |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `ArrowDown`, `ArrowUp`, `Home`, `End`, printable characters, `Enter`, `Space` | As in the open menu.                                                                                                          |
| `ArrowRight`                                                                  | On a submenu row: shows the submenu's items in place and focuses the first.                                                   |
| `ArrowLeft`                                                                   | In a submenu level: back to the parent level, focus on the row it came from.                                                  |
| `Tab`, `Shift+Tab`                                                            | Cycle through what the sheet holds: the menu (one tab stop), the back control, the close button. They do not close the sheet. |
| `Escape`                                                                      | In a submenu level: back to the parent level. At the top level: closes the sheet and returns focus to the trigger.            |

Where text runs from right to left, `ArrowLeft` and `ArrowRight` change
places in all three tables. A menu without a trigger leaves `Tab` to the
browser: there is nothing to move on from.

## Accessibility

- The trigger receives `aria-haspopup="menu"`, `aria-expanded`, and
  `aria-controls` while open, through the trigger props.
- The list has `role="menu"`, named by an `aria-label` or
  `aria-labelledby` given to the menu, else by the `title`, else by its
  trigger. Development warning when it has no name. A submenu is named by its row. The trigger's `aria-controls`
  points at the list.
- Items have `role="menuitem"`, `menuitemcheckbox` or `menuitemradio`;
  the last two carry `aria-checked`. A submenu row has
  `aria-haspopup="menu"` and `aria-expanded`.
- Groups have `role="group"` and are named by their label. Separators
  have `role="separator"`. Neither is focusable.
- Disabled items have `aria-disabled` and stay in the accessibility tree.
- An item is named by its label part only (`aria-labelledby`), and
  described by its description part (`aria-describedby`). Without this the
  description, which sits inside the item, would be read once as part of
  the name and again as the description. The shortcut hint is hidden from
  assistive technology; a consumer who registers a real shortcut passes
  `aria-keyshortcuts` on the item.
- Icons, indicators and chevrons are hidden from assistive technology.
- A critical item is not marked by color alone: its label says what it
  does.
- In the sheet presentation the surface is a modal dialog named by the
  `title` or the trigger. The menu role stays on the list inside it, so
  the heading, the back control and the close button are children of the
  dialog and not of the menu, which may only contain items, groups and
  separators. The back and close controls have names from config.

**Deviation from the ARIA pattern**: the pattern recommends that disabled
items stay focusable. They are skipped here, as in every collection in the
library ([conventions §9](../../conventions.md#9-the-option-contract)).

## Forms

None. A menu is not a form control. Checkbox and radio items hold view
state; to submit a choice with a form, use a form control.

## Styling hooks

**Attributes**: `data-ui` as listed under Anatomy. On a menu surface:
`data-state`, `data-placement`, `data-presentation`. On a list:
`data-keyboard` while a key put focus where it is, which is when the
focused row shows a ring, and `data-sheet` in the sheet presentation. On
items: `data-tone`, `data-active` on the focused item and on the row of an
open submenu, `data-roomy` in the sheet presentation, plus `aria-checked`,
`aria-expanded` and `aria-disabled`.

**Recipes**:

| Recipe                  | Keys                                                                                                           |
| ----------------------- | -------------------------------------------------------------------------------------------------------------- |
| `recipes.menu`          | `base`; `presentations.popover` / `presentations.sheet`; `parts.list`, `back`                                  |
| `recipes.menuItem`      | `base`; `tones.critical`; `parts.indicator`, `icon`, `label`, `description`, `shortcut`, `trailing`, `chevron` |
| `recipes.menuGroup`     | `base`; `parts.label`                                                                                          |
| `recipes.menuSeparator` | `base`                                                                                                         |

Shared recipes: `popup` and `sheet` for the surface, so a menu matches
`Popover` and the popup of `Select`; `item` for the rows, so menu items
match options.

**Component tokens**: `--ui-menu-min-width` (`10rem`),
`--ui-menu-max-width` (`20rem`), `--ui-menu-padding` (`0.25rem`), and
`--ui-menu-offset` for the gap to the trigger, which is
`--ui-popup-offset` without it.

## Configuration

- `defaults.Menu` — `placement`, `offset`, `closeOnEscape`,
  `closeOnOutsidePress`, `closeOnFocusOut`, `closeOnSelect`,
  `keepMounted`.
- `defaults.MenuItem`, `defaults.MenuCheckboxItem`,
  `defaults.MenuRadioItem` — `closeOnSelect`, so a project can keep its
  menus open for checkable items in one place.
- Labels: `labels.menu.back` ("Back"). The sheet's close button uses the
  shared `labels.sheet.close`.
- Icons: `check` (the indicator of checkbox and radio items),
  `chevronRight` (submenu rows), `chevronLeft` (back), `close`.

## Usage sketches

```svelte
<Menu>
  {#snippet trigger({ props })}
    <IconButton {...props} icon={MoreIcon} label="Row actions" />
  {/snippet}

  <MenuItem icon={PencilIcon} onclick={edit}>Edit</MenuItem>
  <MenuItem icon={CopyIcon} shortcut="⌘D" onclick={duplicate}>Duplicate</MenuItem>
  <MenuItem icon={ExternalLinkIcon} href="/orders/{order.id}" target="_blank"
    >Open in new tab</MenuItem
  >
  <MenuSeparator />
  <MenuItem icon={TrashIcon} tone="critical" onclick={remove}>Delete</MenuItem>
</Menu>
```

```svelte
<!-- View settings: checkable items keep the menu open -->
<Menu title="View" closeOnSelect={false} trigger={viewButton}>
  <MenuCheckboxItem bind:checked={showArchived}>Show archived</MenuCheckboxItem>

  <MenuRadioGroup label="Density" bind:value={density}>
    <MenuRadioItem value="comfortable">Comfortable</MenuRadioItem>
    <MenuRadioItem value="compact">Compact</MenuRadioItem>
  </MenuRadioGroup>

  <MenuSubmenu label="Export" icon={DownloadIcon}>
    <MenuItem onclick={() => exportAs("csv")}>CSV</MenuItem>
    <MenuItem onclick={() => exportAs("xlsx")}>Excel</MenuItem>
  </MenuSubmenu>
</Menu>
```

The first sketch writes the `trigger` snippet inline; the second passes
one defined elsewhere as an attribute.

## Decisions

- **Child components, not an `items` array.** Menu structure is authored:
  separators, groups, one critical item, a submenu. An array would need a
  type tag per entry and a snippet for anything unusual. Data-driven menus
  are an `{#each}` over `MenuItem`.
- **Activation is `onclick`.** No new callback name: a menu item is
  pressed like a button, and keyboard activation produces the same click,
  so one handler covers both. `onselect` is already a DOM event with
  another meaning.
- **`MenuSubmenu` is one component**, taking the row's text as `label` and
  the nested items as `children`, in place of separate trigger and content
  components. The row and its menu are never used apart.
- **All four kinds of row carry `data-ui="menu-item"` and share
  `recipes.menuItem`.** This bends the rule that a root carries its own
  component's name: they are one visual thing, and "restyle menu rows"
  should be one entry. They are told apart by role. For the same reason
  `MenuRadioGroup` carries `data-ui="menu-group"` and shares
  `recipes.menuGroup` with `MenuGroup`: it is a labelled group of rows
  that also holds a value.
- **The menu role is on a list inside the surface, not on the surface.**
  In the sheet presentation the surface is a dialog with a heading and
  buttons, none of which may be children of a menu. One structure serves
  both presentations, so content is never moved or remounted between
  them.
- **`title` is the sheet heading and the accessible name, and is not shown
  in the popover presentation.** A menu next to its button does not need a
  heading; a sheet that covers the page does.
- **`closeOnSelect` applies to every kind of item**, checkable ones
  included, with one default (`true`). A settings menu that should stay
  open says so once on the `Menu`.
- **`shortcut` is display only.** Binding keys is the application's job;
  the hint must not pretend otherwise.
- **`MenuItem` has `tone`, not `variant`.** A destructive item is a
  meaning, as on `Button`.
- **Link items are real anchors**, so new-tab and copy-link behavior work.
- **Disabled items are skipped**, consistent with every other collection
  in the library.
- **Focus goes to the first item on every open**, pointer included, as the
  focus scope engine specifies. See MN1.
- **Submenus in a sheet replace the content** (presentation engine). Two
  stacked sheets for one menu is disorienting on a phone.

Corrections made while building (D30):

- **One surface for both presentations, as in `Popover`.** Beside its
  button the surface is `menu`. As a sheet it is the `sheet`, with the
  dialog role, and `menu` is a container in its body. The lists stand in
  the same two boxes in both, so a menu that is kept mounted keeps its
  state from one presentation to the next.
- **A name the consumer gives wins.** `aria-label` and `aria-labelledby`
  on the menu name the list before the `title` and the trigger do, and
  they are taken off the surface, which has no role beside its button.
- **The `title` is in the page in the popover presentation too**, hidden,
  so the list can be named by it. A trigger without an id is given one for
  the same reason.
- **The horizontal arrows follow the direction of the text**, and so does
  the side a submenu opens on.
- **`Tab` without a trigger is left to the browser.** A menu at a point
  has nothing to move on from; focus leaves it and it closes for that.
- **`closeOnSelect` has three levels**: the item, the default props of the
  item's kind, the menu. MN2 keeps one default, and a project that wants
  checkable items to keep its menus open sets
  `defaults.MenuCheckboxItem` and `defaults.MenuRadioItem` once.
- **Plain rows keep the column of the marks.** In a list where any row has
  a check or an icon, a row with neither leaves that room empty. The
  labels of a list start on one line.
- **A press on a submenu's row only opens.** It does not close an open
  submenu: a pointer that rested on the row has opened it already, and the
  press that follows would close it again.
- **Whether a key made the click is read from the click** (`detail` is 0).
  One handler, `onclick`, then knows whether focus goes into the submenu
  and whether the ring shows.
- **The first place a pointer is seen at is no move.** A menu that opens
  under the pointer would hand focus to the row it happens to open on.
  WebKit reports a move for a pointer that stood still.
- **A disabled row takes no focus**, from a press either: a `<div>` with a
  tab index is focused by a press unless the press is refused.
- **A focused row that is removed hands focus to the first row**, so the
  keyboard stays in the menu.
- **The listeners of the rows are on the list.** A handler written on a
  row after the consumer's attributes would replace the consumer's.
- **What a submenu reports**: `trigger` when it opens, `escape` for
  `Escape` and the arrow back, `focus-out` when another row takes the
  pointer or `Tab` leaves, `select` when an item closes the chain, and
  `close-button` for the back control of a sheet.
- **The back control stands over the heading** of the sheet, as a quiet
  button with an arrow and `labels.menu.back`.
- **A submenu stands on its parent's edge.** It is offset by the menu's
  padding, so the two borders are one line, and lifted by as much, so the
  row that opens it and its first row are level.
- **The hover delays are constants**: a pointer rests 150 ms on a row
  before its submenu opens, and a row crossed on the way to an open
  submenu takes over after 300 ms. Neither is a prop or a token until
  somebody needs one.
- **Groups, separators and a radio item outside its group render
  nothing**, with a development warning, as items outside a menu do.
- **A menu's rows are as tall as `--ui-item-height`.** Building this
  showed every list row to be 2 to 3 px taller than its token, the options
  of the choosers included; the `item` recipe's own padding is smaller
  now.
- **A list that is scrolled keeps its place when its layer is placed
  again.** A long menu opened on its last item was pulled back up. The
  cause was in [positioning](../engines/positioning.md), and is fixed
  there for every anchored layer.

Not verified, and why:

- **A screen reader.** The roles, names and states were read as
  Playwright works them out from the page, in the three browsers: the menu
  is named, a disabled item says so, radio items are in named groups, an
  item with a description is named by its label alone, and the shortcut is
  not in the name. That is the standard's algorithm, and no browser's own
  accessibility tree. How a screen reader speaks them, and how many items
  it counts in a sheet, was not heard.
- **A phone.** The sheet was tried at a phone's width with Chromium's
  emulated finger. On iOS nothing was tried.
- **Forced colors, a coarse pointer** in Chromium only, by emulation.

## Acceptance checklist

- [x] Trigger toggles; `aria-haspopup`, `aria-expanded` and
      `aria-controls` follow.
- [x] Every row of every key table behaves as written, including wrap,
      typeahead and `Space` during typeahead.
- [x] Sheet presentation with a keyboard: `Tab` reaches the menu, the back
      control and the close button; entering a submenu focuses its first
      item; going back focuses the row it came from.
- [ ] In the sheet the dialog and the menu are separate elements, and a screen
      reader reports the right number of items.
      They are two elements, and the menu holds only its rows, which is
      tested. No screen reader has counted them in the sheet. In the popover
      the three count a menu of four items and a separator differently: NVDA
      with Chromium says "4 of 4" of the last, with Firefox "1 of 1" (it
      counts on either side of the separator), and VoiceOver "5 of 5" (it
      counts the separator). The markup is the pattern's, and the library sets
      no positions on rows a consumer writes.
- [ ] An item with a description is read as label, then description, once
      each.
      The item is named by its label alone and described by its
      description alone, which is tested. Not heard with a screen reader.
- [x] `onclick` fires once for pointer and once for keyboard activation.
- [x] `closeOnSelect` on the menu and per item; activating an item in a
      submenu closes the whole chain; `onopenchange` reports `select`.
- [x] Checkbox items toggle `checked`; radio items set the group's
      `value`; both fire their change callbacks for user changes only.
- [x] Link items navigate by click, keyboard, middle click and modifier
      click.
- [x] Disabled items are skipped by keys and typeahead, do nothing when
      pressed, and are exposed as disabled.
- [x] Submenus open by click, `ArrowRight` and hover; close by
      `ArrowLeft`, `Escape` and hovering another row; survive a diagonal
      pointer path; flip when there is no room.
- [x] `Escape` closes one level; `Tab` closes everything and moves focus
      on.
- [x] Focus returns to the trigger on close; not pulled back after a
      press on another control.
- [x] Items added and removed while open keep document order in
      navigation.
- [ ] Roles and names match the Accessibility section, checked with a screen
      reader in each supported browser.
      They match as Playwright works them out from the page in each browser.
      Heard on GitHub's runners on 2026-12-05, under VoiceOver with WebKit and
      NVDA with Chromium and with Firefox: the trigger as a button with a
      menu, collapsed; each item by its label with its place; the trigger
      again after `Escape`. Checkbox and radio items, submenus and
      descriptions have not been heard.
- [x] Inside a `Dialog` and inside a `Popover`, the menu works and
      `Escape` closes only the menu.
- [x] Compact viewport: sheet with 44 px rows; a submenu replaces the
      content with a back control; closing closes every level.
- [x] A long menu scrolls and keeps the focused item in view.
- [x] Matches `Popover` and `Select` popups in surface and row style;
      light and dark; both densities.
- [x] Renders nothing on the server while closed and hydrates without
      warnings.

## Open questions

| #   | Question                                                                                                                                      | Leaning                                                                                                              |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| MN1 | When opened with a pointer, should focus go to the first item (current) or to the menu surface with no item highlighted, as desktop menus do? | First item, as the focus scope engine says. Try the other in the playground; changing it touches the engine's table. |
| MN2 | Should checkbox and radio items default to keeping the menu open?                                                                             | No. One default for every item is easier to predict; set `closeOnSelect={false}` on the menu.                        |
| MN3 | Should a `MenuItem` whose `onclick` returns a promise show a pending state, as `Button` does?                                                 | Not in 1.0. The menu closes on activation, so there is nothing left to show the state on.                            |
