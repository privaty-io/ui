# Toolbar

Status: In review · Tier 1.x · Phase 6 · v0: new

## Purpose

A row (or column) of controls that act on the same thing: the actions above
a table, formatting controls, the tools of an editor. It groups them for
assistive technology and makes the whole set one tab stop, with the arrow
keys moving between the controls.

Three components, because the consumer authors the structure (D2):

| Component          | What it is                                     |
| ------------------ | ---------------------------------------------- |
| `Toolbar`          | The container and the keyboard behavior.       |
| `ToolbarGroup`     | Controls that belong together inside it.       |
| `ToolbarSeparator` | A dividing line between groups.                |

Use something else when:

| Need                                             | Use                                   |
| ------------------------------------------------ | ------------------------------------- |
| Two or three buttons with nothing else           | Plain buttons. A toolbar earns its keep at three controls or more. |
| Buttons joined into one unit                     | [`ButtonGroup`](./button-group.md) (also usable inside a toolbar) |
| A list of actions behind one button              | [`Menu`](./menu.md)                   |
| A tile's title with a few actions                | [`TileHeader`](./tile-header.md)      |
| Site navigation                                  | The navigation components in `@privaty/ui-layouts` |

## Anatomy

| Component          | Part | `data-ui`           | Element | Notes                               |
| ------------------ | ---- | ------------------- | ------- | ----------------------------------- |
| `Toolbar`          | Root | `toolbar`           | `<div>` | The target element.                 |
| `ToolbarGroup`     | Root | `toolbar-group`     | `<div>` | The target element of the group.    |
| `ToolbarSeparator` | Root | `toolbar-separator` | `<div>` |                                     |

The controls are the consumer's: `Button`, `IconButton`, `ToggleButton`,
`Link`, `ButtonGroup`, `SegmentedControl`, and the triggers of `Menu`,
`Popover` and `Select`. No wrapper component per control.

## API

### Types

None of its own.

### `Toolbar`

Rest props go to the root.

| Prop          | Type                     | Default        | Notes                                                               |
| ------------- | ------------------------ | -------------- | ------------------------------------------------------------------- |
| `orientation` | `Orientation`            | `"horizontal"` | The axis the controls are laid out on and the arrow keys follow.    |
| `children`    | `Snippet`                | required       | Controls, `ToolbarGroup`s and `ToolbarSeparator`s.                  |
| `class`       | `ClassValue`             | —              | Root.                                                               |
| `ref`         | `HTMLDivElement \| null` | `null`         | Bindable.                                                           |

The toolbar needs a name: pass `aria-label` or `aria-labelledby`.

### `ToolbarGroup`

Rest props go to the group root. `children` (required), `class`, `ref`. An
`aria-label` names the group; without one it is a visual grouping only.

### `ToolbarSeparator`

No props of its own. `class` and rest props go to the root. It runs across
the toolbar's axis by itself.

### Snippets

Only `children`.

### Callbacks

None.

### Exported methods

None.

## Behavior

### Items

- The toolbar's **items** are the focusable controls inside it, in
  document order, at any depth (inside groups and button groups too). The
  toolbar finds them itself; a consumer's own `<button>` counts like a
  library one.
- **Disabled tools stay items.** A disabled `Button`, `IconButton` or
  `ToggleButton` inside a toolbar is marked `aria-disabled` instead of
  natively disabled, stays focusable with the arrow keys and ignores
  activation, as the pattern recommends: a keyboard user can then find out
  that the tool exists and that it is unavailable. A loading button is an
  item for the same reason.
- A consumer's own natively disabled control cannot take focus and is not
  an item.
- **Text and value controls are not items.** A text field, number input,
  combobox with a text field, or slider inside a toolbar needs the arrow
  keys for itself. It stays an ordinary tab stop in the page's tab order
  and the toolbar's arrow keys skip it. Put such a control at the start or
  the end of the toolbar, and prefer at most one.
- A `SegmentedControl` inside a toolbar contributes each of its segments
  as an item. There, moving onto a segment does not select it; `Enter` or
  `Space` does (see Keyboard).
- Items added, removed, disabled or reordered while mounted are picked up.

### One tab stop

- `Tab` into the toolbar lands on the item that last had focus in it, or
  the first item the first time. `Tab` again leaves the toolbar.
- The arrow keys along the toolbar's axis move between items and wrap
  ([collection engine](../engines/collection.md#navigation)). There is no
  typeahead.
- If the remembered item is removed, the first item becomes the tab stop.
- Pressing an item with a pointer makes it the tab stop.

### Controls that open something

- A `Menu`, `Popover` or `Select` trigger is an item like any other. In a
  horizontal toolbar the vertical arrows are not the toolbar's, so
  `ArrowDown` opens a menu or select as usual. In a vertical toolbar the
  vertical arrows move between items, and such triggers open with `Enter`
  or `Space`.
- A closed `Select` trigger also gives `Home` and `End` to the toolbar.
  On its own it would use them to open with the first or last option
  active ([`Select`](./select.md#keyboard)); inside a toolbar they move to
  the first or last tool, like every other item. Once its popup is open
  the keys are the select's again.
- While a popup opened from the toolbar is open, the keys belong to the
  popup. Closing it returns focus to its trigger, and the toolbar's arrow
  keys work again.

### Layout

- Controls are laid out in a row or column with a gap from
  `--ui-toolbar-gap`. Groups keep their controls together.
- A horizontal toolbar wraps onto further lines when it runs out of room.
  The arrow keys keep following document order across lines.
- The toolbar sets nothing on its controls: their `size` comes from
  density, their `variant` from each control.
- **Small screens and touch.** No behavior of its own beyond wrapping. An
  overflow menu is not built in (TLB1).

## Keyboard

Follows the ARIA "toolbar" pattern.

| Key                                  | Action                                                                             |
| ------------------------------------ | ---------------------------------------------------------------------------------- |
| `Tab`, `Shift+Tab`                   | Into the toolbar: to its remembered item. From an item: out of the toolbar.        |
| `ArrowRight`, `ArrowLeft`            | Horizontal toolbar: next or previous item. Wraps.                                  |
| `ArrowDown`, `ArrowUp`               | Vertical toolbar: next or previous item. Wraps. Horizontal toolbar: left to the focused control. |
| `Home`, `End`                        | First or last item.                                                                |
| `Enter`, `Space`                     | Activates the focused control, as that control defines. On a segment of a `SegmentedControl`: selects it. |

## Accessibility

- The root has `role="toolbar"`, `aria-orientation`, and the name passed
  in `aria-label` or `aria-labelledby`. Development warning without a
  name.
- `ToolbarGroup` has `role="group"` when it is named, and no role
  otherwise. `ToolbarSeparator` has `role="separator"` with the
  orientation across the toolbar's axis.
- Exactly one item is in the tab order; the others are focusable from
  script only. Controls that are not items keep their own tab stop.
- Each control keeps its own role, name and state. Icon-only controls need
  their label as anywhere else.
- A disabled tool is exposed with `aria-disabled="true"` and stays
  reachable with the arrow keys.
- **Deviation from the pattern**: the pattern has a nested radio group
  move between its buttons with the arrow keys of the cross axis. Here the
  segments join the toolbar's own sequence, so one pair of arrow keys
  reaches everything.
- Fewer than three items: development note that a toolbar is not needed.

## Forms

None. Controls inside a toolbar take part in whatever form they belong to.

## Styling hooks

**Attributes**: `data-ui` as listed under Anatomy; `data-orientation` on
the toolbar and on separators.

**Recipes**:

| Recipe                     | Keys                                             |
| -------------------------- | ------------------------------------------------ |
| `recipes.toolbar`          | `base`; `orientations.horizontal` / `vertical`   |
| `recipes.toolbarGroup`     | `base`                                           |
| `recipes.toolbarSeparator` | `base`                                           |

The default toolbar is unstyled apart from layout: no background and no
border, so it sits in a tile header or above a table without adding a box.

**Component tokens**: `--ui-toolbar-gap` (between controls and groups).

## Configuration

- `defaults.Toolbar` — default props.
- Labels: none. Icons: none.

## Usage sketches

```svelte
<Toolbar aria-label="Order actions">
  <Button icon={PlusIcon}>New order</Button>
  <Button icon={DownloadIcon}>Export</Button>

  <ToolbarSeparator />

  <ToolbarGroup aria-label="View">
    <ToggleButton icon={ListIcon} label="List" bind:pressed={list} />
    <ToggleButton icon={GridIcon} label="Board" bind:pressed={board} />
  </ToolbarGroup>

  <Menu>
    {#snippet trigger({ props })}
      <IconButton {...props} icon={MoreIcon} label="More actions" />
    {/snippet}
    <MenuItem onclick={archiveAll}>Archive all</MenuItem>
  </Menu>

  <!-- Not an item: its own tab stop, placed last -->
  <SearchInput label="Search orders" labelPlacement="hidden" bind:value={search} class="ms-auto" />
</Toolbar>
```

## Decisions

- **Items are found, not declared.** A `ToolbarItem` wrapper around every
  control would be a tax on the common case and would not fit the trigger
  contract, which adds no wrappers either.
- **Text and value controls keep their keys and their own tab stop.** The
  alternative, stealing the arrow keys when the caret is at the end of a
  field, is unpredictable. The pattern itself advises against such
  controls in toolbars; this is the least surprising way to allow one.
- **Segments join the toolbar's sequence.** One pair of arrow keys for the
  whole toolbar is easier than "left and right here, up and down there".
  It costs `SegmentedControl` its selection-follows-focus rule inside a
  toolbar, which that spec needs to state.
- **Disabled tools stay focusable.** This follows the pattern and differs
  from a disabled button elsewhere, which cannot take focus. In a toolbar
  the arrow keys would otherwise jump over it, and a keyboard user would
  never learn that the tool is there.
- **Named through `aria-label`.** A toolbar's name is never visible, so it
  is not the shared `label` prop, which is visible unless hidden.
- **`ToolbarGroup` and `ToolbarSeparator` exist**, parallel to `MenuGroup`
  and `MenuSeparator`. A separator that knows the toolbar's orientation
  saves writing it on every `Divider`.
- **It wraps.** Hiding controls behind a computed overflow menu needs
  measurement and a duplicate rendering of every control as a menu item;
  that is a separate piece of work (TLB1).
- **No skin.** A toolbar is behavior and semantics; the surface it sits on
  already has a look.

## Acceptance checklist

- [ ] One tab stop: `Tab` enters at the remembered item and leaves on the
      next press.
- [ ] Arrow keys along the axis move and wrap; `Home` and `End` work;
      both orientations.
- [ ] Items inside `ToolbarGroup` and `ButtonGroup` are part of the
      sequence.
- [ ] A disabled library button stays reachable with the arrow keys, is
      announced as disabled and ignores activation; a consumer's natively
      disabled control is skipped; a loading button is an item.
- [ ] `Home` and `End` on a closed `Select` trigger move to the first and
      last tool.
- [ ] A text field in the toolbar is its own tab stop, keeps its arrow
      keys, and is skipped by the toolbar's.
- [ ] A `Menu` or `Select` trigger opens with `ArrowDown` in a horizontal
      toolbar and with `Enter` in a vertical one; focus returns to it on
      close and the arrow keys resume.
- [ ] Segments of a `SegmentedControl` are items; arrowing does not
      select, `Enter` and `Space` do.
- [ ] Items added, removed and disabled while mounted keep the sequence
      and the tab stop correct.
- [ ] `role="toolbar"`, orientation and name are exposed; a missing name
      warns in development.
- [ ] A horizontal toolbar wraps and stays navigable.
- [ ] Rest props reach the root; `ref` is the root.

## Open questions

| #    | Question                                                                                         | Leaning                                                                                       |
| ---- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| TLB1 | Should a toolbar collapse controls that do not fit into an overflow menu?                        | Later. It needs each control to describe itself as a menu item. Until then the toolbar wraps. |
| TLB2 | Should `Toolbar` pass a `size` and `variant` to its controls, as `ButtonGroup` does?             | No. Density covers size, and a toolbar mixes kinds of controls that do not share variants.    |
