# ScrollArea

Status: Built (2026-12-02) · Tier 1.0 · Phase 1 · v0: new (tables style their own
scrollbars)

## Purpose

A region that scrolls inside the page: a long list in a tile, a wide table,
the body of a panel. It gives every such region the same themed scrollbars,
makes it reachable by keyboard, and can mark the edges where more content
continues.

It is the browser's own scrolling with a skin. Nothing about how scrolling
feels is replaced.

Use something else when:

| Need                                        | Use                                                                    |
| ------------------------------------------- | ---------------------------------------------------------------------- |
| The page itself scrolling                   | Nothing. The theme file styles the page's scrollbars.                  |
| The body of a `Dialog`, `Drawer` or `Sheet` | Nothing. They scroll their own body.                                   |
| Text cut off on one line                    | `Truncate`                                                             |
| Thousands of rows                           | Virtualization is out of scope ([core non-goals](../README.md#scope)). |

## Anatomy

| Part | `data-ui`     | Element | Notes                                                                    |
| ---- | ------------- | ------- | ------------------------------------------------------------------------ |
| Root | `scroll-area` | `<div>` | The scrolling element and the target element. Holds `children` directly. |

There is no inner viewport, no scripted scrollbar and no thumb element.
The scrollbars are the browser's, styled.

## API

### Types

```ts
type ScrollAreaOrientation = Orientation | "both";
```

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLDivElement>`.

| Prop          | Type                     | Default      | Notes                                                                                     |
| ------------- | ------------------------ | ------------ | ----------------------------------------------------------------------------------------- |
| `orientation` | `ScrollAreaOrientation`  | `"vertical"` | Which way it scrolls. The other axis does not scroll and its content wraps or is clipped. |
| `shadows`     | `boolean`                | `false`      | Marks each edge where content continues beyond it.                                        |
| `children`    | `Snippet`                | required     | The content.                                                                              |
| `class`       | `ClassValue`             | —            | Root. The size limit goes here (`max-h-80`, `h-full`).                                    |
| `ref`         | `HTMLDivElement \| null` | `null`       | Bindable. The scrolling element: read and set its scroll position on it.                  |

### Snippets

Only `children`.

### Callbacks

None of its own. The native `onscroll` and `onscrollend` pass through.

### Exported methods

None. Scroll through `ref` with the platform's own methods.

## Behavior

- **Size.** A scroll area scrolls only if something limits its size: a
  height or maximum height for vertical scrolling, a width for horizontal.
  The limit is a class on the root. Without one it grows with its content
  and never scrolls.
- **Scrollbars.** Thin, in theme colors, with a transparent track. They
  appear only on the axes that actually overflow. Where the operating
  system uses overlay scrollbars (touch devices, macOS by default), those
  are used and take no space.
- **No layout shift.** Where scrollbars take space, that space is reserved
  on the scrolling axis even when nothing overflows, so content does not
  jump when it starts to.
- **Edge marks.** With `shadows`, an edge shows a soft mark while there is
  content beyond it, and none when scrolled all the way to that edge. They
  follow scrolling without lag and never cover or block content.
- **Scrolling itself is native**: wheel, touch with momentum, keyboard,
  drag on the scrollbar, find-in-page, and scrolling a focused element into
  view all work as in any scrolling element.
- **Chaining.** Reaching the end of a scroll area hands scrolling on to the
  page, as browsers do by default. A project that wants to stop that adds
  the containment utility on `class`.
- **Sticky content** inside (a list header) sticks to the scroll area.
- **Server rendering.** Rendered as a plain scrolling element. Anything
  that depends on measuring overflow (the tab stop below, edge marks where
  they need script) starts after hydration.
- **Small screens and touch.** Unchanged; the platform's overlay
  scrollbars and momentum apply.

## Keyboard

| Key                                                      | Action                                                              |
| -------------------------------------------------------- | ------------------------------------------------------------------- |
| `Tab`                                                    | Focuses the scroll area, when it is a tab stop (see Accessibility). |
| Arrow keys, `PageUp`, `PageDown`, `Home`, `End`, `Space` | Scroll it, as the browser defines.                                  |

## Accessibility

- **Reachable by keyboard.** A scroll area that overflows and contains
  nothing focusable is a tab stop, so a keyboard user can scroll it. One
  that contains focusable content is not: tabbing through the content
  scrolls it.
- **Named when focusable.** A scroll area that can take focus needs a
  name: pass `aria-label` or `aria-labelledby`. With a name it has
  `role="group"`. Development warning when it becomes a tab stop without
  one.
- It is not a landmark. A scrolling region that is a real section of the
  page is a [`Tile`](./tile.md) with a scroll area inside.
- The focus ring shows on the scroll area on keyboard focus and is not
  clipped by its own overflow.
- Edge marks are decorative and hidden from assistive technology.
- Scrollbar thumbs meet 3:1 against what is behind them, and stay visible
  in forced-colors mode (the system's colors apply).

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="scroll-area"`, `data-orientation`,
and, for the edge marks, `data-overflow-top`, `data-overflow-bottom`,
`data-overflow-left`, `data-overflow-right`, each present while there is
content beyond that edge.

**Recipe** (`recipes.scrollArea`): `base` (the scrollbar skin, the reserved
space, the focus ring, and the edge marks, which the root draws itself
from the `data-overflow-…` attributes); `orientations.vertical` /
`horizontal` / `both`. There are no `parts`: the root is the only
element.

The scrollbar skin in `base` is the one the theme file applies to the page
and that other packages use for their own scrolling regions, so every
scrollbar in a project matches.

**Component tokens**: `--ui-scroll-area-thumb` (defaults to
`--ui-line-control`), `--ui-scroll-area-thumb-hover` (defaults to
`--ui-line-control-hover`), `--ui-scroll-area-shadow-size`.

The measuring of the edges and the fade are shared with the body of a
modal ([layers](../engines/layers.md)), which is no `ScrollArea`: a change
to `--ui-scroll-area-shadow-size` changes both.

The attachment behind both, `scrollEdges`, is exported from the main
entry with its `ScrollStop` type, for a surface of a sibling package that
scrolls and is no `ScrollArea`: the main area of a page in
`@privaty/ui-layouts`. It marks the edges with more beyond them and, given
a stop, makes the surface a tab stop while it overflows and holds none.

## Configuration

- `defaults.ScrollArea` — default props.
- Labels: none. Icons: none.

## Usage sketches

```svelte
<ScrollArea class="max-h-80" aria-label="Activity log">
  <ActivityList {events} />
</ScrollArea>

<!-- A wide table inside a flush tile, with edge marks -->
<Tile title="Orders" flush>
  <ScrollArea orientation="horizontal" shadows aria-label="Orders table">
    <OrdersTable />
  </ScrollArea>
</Tile>
```

## Decisions

- **Native scrolling with styled scrollbars, no scripted ones.** Scripted
  scrollbars re-implement momentum, keyboard scrolling, focus scrolling and
  touch, and each re-implementation is slightly wrong somewhere. What
  projects actually asked of v0 was scrollbars that match the theme.
- **The root is the scroller.** No viewport wrapper means classes on the
  root arrange the content directly, as with `Tile`.
- **`orientation` adds `"both"`.** The shared `Orientation` names one
  axis; a scroller can have two. The two shared words keep their meaning,
  and a third is added for the case they cannot express.
- **`shadows` is the feature's common name** ("scroll shadows"), even
  though a theme may draw the mark as a fade or a line.
- **A tab stop only when it has to be.** Always focusable would add a stop
  to every list of links; never focusable locks keyboard users out of
  plain scrolling text.
- **Under a modal it is asked as if the page took input** (found
  2026-12-07, building the tables). A part of the page that a modal holds
  is inert, and nothing in it can be reached: a scroll area there took
  itself for a tab stop for as long as the modal stood over it, warned of
  having no name, and dropped the tab index as the modal left, with the
  focus it had just been given. What decides is whether it holds a tab
  stop of its own (`hasTabStop`), which leaves out only what is inert
  inside it. The panel of a tab and the body of a modal ask the same way.
- **Firefox's own tab stop is left alone** (decided 2026-12-07; was SA3).
  Firefox makes a scroller a tab stop whatever it holds, and NVDA reads
  the content of what took the focus there: a whole table, heard on the
  playground's `/table`. A `tabindex="-1"` on an area with focusable
  content would take the stop away, and would let a press focus the area
  in every browser, which takes the focus from a field for a press on
  plain text. One stop more in one browser costs less than that.
- **`role="group"`, not `region`.** Scroll areas are too common to be
  landmarks.
- **A stop that is given no name leaves the surface its role.** The
  attachment made every stop a group, and took the role away again with
  the stop. The main area of a page is a stop while it overflows and a
  landmark all along: only a role and a name the attachment gave are
  taken back. Found when the layouts were built.
- **Size is a class.** A `maxHeight` prop would repeat one utility
  ([conventions §2](../../conventions.md#2-naming)).
- **No "reached the end" callback.** Loading more on scroll is the
  consumer's logic on `onscroll` or an observer of its own (SA2).

## Acceptance checklist

- [x] Scrolls on the chosen axis only; both axes with `"both"`.
- [x] Scrollbars are themed in light and dark in Chromium, Firefox and
      WebKit, and are the system's overlay scrollbars where those apply.
      (The computed `scrollbar-color` and `scrollbar-width` are asserted.
      Playwright's headless Firefox hides every scrollbar, so there the
      width is compared with what the browser allows.)
- [x] Content does not shift when overflow starts or stops.
- [x] `shadows`: a mark on each edge with content beyond it, none at the
      ends, no mark when nothing overflows; marks never intercept presses.
- [x] Overflowing with no focusable content: it is a tab stop and scrolls
      with the keyboard. With focusable content: it is not a tab stop.
      _In Firefox it is one all the same, of the browser's own, and is left
      so: see Decisions._
- [x] A focusable scroll area without a name warns in development; with a
      name it is exposed as a named group.
- [x] The focus ring is fully visible.
- [x] Sticky children stick; find-in-page and focus scrolling work.
- [x] `ref` is the scrolling element; native scroll handlers reach it.
- [x] Server-renders and hydrates without warnings or a visible jump.
- [ ] Usable in forced-colors mode. (The scrollbars take the system's colors
      and the focus ring is an outline. The fade of `shadows` is a mask,
      which the mode leaves alone. Not yet seen in the contrast themes of
      Windows.)

## Open questions

| #   | Question                                                                 | Leaning                                                                                          |
| --- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| SA1 | Should scrollbars be able to hide until the area is hovered or scrolled? | No prop. It is skin: a recipe can do it, and the default keeps them visible for discoverability. |
| SA2 | Should there be a callback when the end is reached, for loading more?    | Not in 1.0. Add it with the first component that needs it (a long `Listbox` or `Combobox`).      |
