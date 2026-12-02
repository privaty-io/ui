# ContextMenu

Status: Approved · Tier 1.x · Phase 6 · v0: new

## Purpose

A [`Menu`](./menu.md) that opens where the user asks for it instead of
from a button: on right-click, on long-press with a finger, or from the
keyboard. For the actions of a table row, a file in a list, an item on a
canvas.

It is the same menu. `ContextMenu` replaces only `Menu` itself; the items
inside are `MenuItem`, `MenuCheckboxItem`, `MenuRadioGroup`,
`MenuRadioItem`, `MenuGroup`, `MenuSeparator` and `MenuSubmenu`, unchanged.
This spec states what differs from `Menu` and nothing else.

A context menu is a shortcut, never the only way: it is invisible until
asked for. Every action in it must also be reachable from something
visible, usually a `Menu` behind a "more" button with the same items.

Use something else when:

| Need                                      | Use                             |
| ----------------------------------------- | ------------------------------- |
| Actions behind a visible button           | `Menu`                          |
| A panel at a point, not a list of actions | `Popover` with an `anchor` rect |

## Anatomy

| Part    | `data-ui` | Element        | Notes                                                                                         |
| ------- | --------- | -------------- | --------------------------------------------------------------------------------------------- |
| Area    | —         | the consumer's | Rendered by the `trigger` snippet. Not wrapped. The region the menu applies to.               |
| Surface | `menu`    | `<div>`        | The root and target element. A menu surface, with all of [`Menu`'s parts](./menu.md#anatomy). |

The surface and everything in it carry `Menu`'s `data-ui` names, plus
`data-context` on the surface.

## API

### Types

```ts
type ContextMenuCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "select"
  | "swipe";
```

### Props

Rest props go to the surface.

**From the overlay contract**, with these defaults: `open` (bindable,
`false`), `flip`, `shift`, `viewportPadding`, `presentation` (`"auto"`, see
[Behavior](#presentation)), `closeOnEscape`, `closeOnOutsidePress`,
`closeOnFocusOut` (`true`), `closeOnSelect` (`true`), `keepMounted`.

Not taken: `placement`, `offset`, `matchAnchorWidth`, `anchor`. The menu is
placed at the point it was asked for.

| Prop       | Type                     | Default | Notes                                                                                                                                     |
| ---------- | ------------------------ | ------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `title`    | `string \| Snippet`      | —       | Names the menu and is the heading in the sheet presentation. Without it the name comes from config. Redefines the HTML `title` attribute. |
| `disabled` | `boolean`                | `false` | The area behaves as if there were no context menu: the platform's own menu appears.                                                       |
| `class`    | `ClassValue`             | —       | Surface.                                                                                                                                  |
| `classes`  | as `Menu`                | —       |                                                                                                                                           |
| `ref`      | `HTMLDivElement \| null` | `null`  | Bindable. The surface.                                                                                                                    |

### Snippets

| Snippet    | Argument          | Notes                                                                                                                             |
| ---------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `trigger`  | `{ props, open }` | Required. Spread `props` onto the element that is the area. See [Decisions](#decisions) for how this differs from other triggers. |
| `children` | —                 | Required. `Menu`'s item components.                                                                                               |

### Callbacks

| Callback       | Arguments                                            | Notes                                                                                                                                          |
| -------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `onopenchange` | `(open, { reason: ContextMenuCloseReason, target })` | On opening, `reason` is `trigger` and `target` is the element that was pressed or focused, so one menu on a list can tell which row was meant. |

### Exported methods

None.

## Behavior

Everything under [`Menu` → Behavior](./menu.md#behavior) applies to the
open menu: items, activation, submenus, size and scrolling. What differs is
how it opens and where.

### Opening

| How                                                                   | Where the menu appears                                             |
| --------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Right-click (or the platform's equivalent) in the area                | At the pointer.                                                    |
| Long press in the area, on a coarse pointer                           | As a bottom sheet ([gestures](../engines/gestures.md#long-press)). |
| `Shift+F10` or the context-menu key, with focus on or inside the area | At the focused element.                                            |
| `open` set from outside                                               | At the area's top-left corner.                                     |

- The platform's own context menu is suppressed in the area, and on touch
  so are the long-press callout and text selection.
- **Text fields keep the platform's menu.** A right-click in a text input,
  text area or editable region inside the area opens the browser's menu
  (paste, spelling), not this one.
- Asking again while it is open (a right-click elsewhere in the area)
  moves the menu: it closes and reopens at the new point.
- **Nested areas**: the innermost area's menu opens.
- A menu with no items does not open, and the platform's menu is not
  suppressed.

### Position

- The menu's top-left corner sits at the point, as an
  [`AnchorRect`](../engines/positioning.md#api) with no size. It flips to
  the other side of the point and shifts along the edge to stay on screen.
- The point is fixed in the viewport. If the page or a scrolling ancestor
  of the area scrolls, the menu closes, reporting `outside-press`
  ([layers](../engines/layers.md#dismissal)).
- A viewport resize does not close it: zooming the page in to read the
  menu and raising an on-screen keyboard both resize the viewport. The
  menu is repositioned to stay on screen instead.

### Presentation

`presentation="auto"` follows how the menu was asked for, not the width of
the viewport ([presentation engine](../engines/presentation.md#choosing-a-presentation)):

- With a mouse or the keyboard: a popover at the point, also in a narrow
  window.
- With a long press on a coarse pointer: a bottom sheet, as `Menu`'s
  sheet (44 px rows, submenus replace the content, a close button).

`"popover"` and `"sheet"` force one or the other.

### Closing and focus

- Opening moves focus to the first enabled item, as in `Menu`.
- It closes like a `Menu`: `Escape`, a press outside, focus leaving, an
  item chosen. A right-click outside closes it and lets whatever was
  pressed handle the click.
- On close, focus returns to the element that had it before the menu
  opened ([focus scope](../engines/focus-scope.md#returning-focus)).

## Keyboard

**Focus on or inside the area, menu closed**

| Key                               | Action                                 |
| --------------------------------- | -------------------------------------- |
| `Shift+F10`, the context-menu key | Opens the menu at the focused element. |

**Menu open**: the [`Menu` key table](./menu.md#keyboard), unchanged.

## Accessibility

- The surface has `role="menu"`. Its name is the `title`, else
  `aria-label`, else `labels.contextMenu.title` from config; it is never
  unnamed.
- The area gets no `aria-haspopup` and no `aria-expanded`. ARIA has no way
  to announce that a region has a context menu, which is one more reason
  the actions must also exist somewhere visible.
- Keyboard users can only open the menu when focus is on or inside the
  area. An area with nothing focusable in it should be focusable itself,
  or its menu is pointer-only.
- Items, groups and submenus are exposed exactly as in `Menu`.
- In the sheet presentation the surface is a modal dialog named like the
  menu, with the menu role on the list inside it, exactly as in
  [`Menu`](./menu.md#accessibility).

## Forms

None.

## Styling hooks

**Attributes**: as `Menu`. The surface also has `data-context`.

**Recipe**: none of its own. The surface uses `recipes.menu`, and the
items their own recipes, so a context menu and a menu cannot look
different. A project that wants them to differ styles against
`data-context`.

**Component tokens**: `Menu`'s (`--ui-menu-min-width`,
`--ui-menu-max-width`, `--ui-menu-padding`).

## Configuration

- `defaults.ContextMenu` — default props.
- Labels: `labels.contextMenu.title` ("Actions"), the fallback name. The
  sheet's back and close controls use `labels.menu.back` and
  `labels.sheet.close`.
- Icons: as `Menu`.

## Usage sketches

```svelte
<!-- The same items behind a visible button and on right-click -->
{#snippet rowActions()}
  <MenuItem icon={PencilIcon} onclick={() => edit(row)}>Edit</MenuItem>
  <MenuItem icon={CopyIcon} onclick={() => duplicate(row)}>Duplicate</MenuItem>
  <MenuSeparator />
  <MenuItem icon={TrashIcon} tone="critical" onclick={() => remove(row)}>Delete</MenuItem>
{/snippet}

<ContextMenu title={row.name} children={rowActions}>
  {#snippet trigger({ props })}
    <tr {...props}>
      <td>{row.name}</td>
      <td>
        <Menu children={rowActions}>
          {#snippet trigger({ props })}
            <IconButton {...props} icon={MoreIcon} label="Actions for {row.name}" />
          {/snippet}
        </Menu>
      </td>
    </tr>
  {/snippet}
</ContextMenu>
```

```svelte
<!-- One menu for a whole list: the target says which item was meant -->
<ContextMenu onopenchange={(open, { target }) => open && (current = itemOf(target))}>
  {#snippet trigger({ props })}
    <ul {...props}>…</ul>
  {/snippet}

  <MenuItem onclick={() => rename(current)}>Rename</MenuItem>
</ContextMenu>
```

## Decisions

- **No second family of item components.** A context menu and a menu hold
  the same items; one set of components means one set of rows to learn,
  style and test, and the same snippet of items can feed both.
- **The surface is a `menu`**, with `Menu`'s part names and recipe. This
  bends the rule that a root carries its own component's name, for the
  same reason `Menu`'s four row kinds share one: it is one visual thing.
- **The `trigger` snippet marks an area, not a button.** It is the same
  contract (an opaque `props` bag spread on one element, no wrapper), with
  one difference: the element does not have to be focusable, and it gets
  no ARIA attributes.
- **No `placement`.** There is one sensible place: at the point.
- **`auto` follows the input, not the viewport width.** A right-click in a
  narrow desktop window should not raise a bottom sheet, and a long press
  on a tablet should not produce a tiny menu under the finger.
- **Text fields keep the browser's menu.** Taking paste and spell-check
  away costs more than a missing custom menu.
- **`disabled` restores the platform's menu** instead of showing nothing.
- **Always named.** With no trigger button to borrow a name from, config
  supplies one.

## Acceptance checklist

- [ ] Right-click in the area opens the menu at the pointer and suppresses
      the platform's menu; outside the area the platform's menu is
      untouched.
- [ ] Long press on a coarse pointer opens the sheet; a tap or a scroll
      does not; the platform's callout and selection do not appear.
- [ ] `Shift+F10` and the context-menu key open it at the focused element
      when focus is on or inside the area.
- [ ] A right-click inside a text field in the area opens the browser's
      menu.
- [ ] Right-clicking again while open moves the menu.
- [ ] The menu stays on screen at every edge and corner.
- [ ] Scrolling the page closes it and reports `outside-press`; zooming
      or another viewport resize repositions it and keeps it open.
- [ ] Every row of `Menu`'s open-menu key table works; submenus work.
- [ ] Focus goes to the first item on open and back to where it was on
      close.
- [ ] `onopenchange` reports `target` on opening and a reason on closing.
- [ ] `disabled` leaves the platform's menu in place.
- [ ] Nested areas open the innermost menu.
- [ ] The same items snippet renders identically in a `Menu` and a
      `ContextMenu`.
- [ ] Renders nothing on the server while closed.

## Open questions

| #   | Question                                                                                                    | Leaning                                                                                                        |
| --- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| CM1 | Should holding a modifier while right-clicking always give the platform's menu, as some browsers do anyway? | Leave it to the browser. Do not add a rule of our own.                                                         |
| CM3 | Should the items receive the `target` (as an argument of `children`) so they need no outside state?         | Not in 1.x. `Menu`'s `children` takes no argument, and sharing the items snippet between the two matters more. |
