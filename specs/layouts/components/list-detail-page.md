# ListDetailPage

Status: Approved · Tier 1.0 · Phase L3 · v0: `ListDetail`, rebuilt without
the resizable split

## Purpose

A list of entries beside the detail of the chosen one: orders and an
order, messages and a message. Two core
[`Tile`](../../core/components/tile.md)s side by side on a large screen;
one at a time, with a way back, on a compact viewport.

The scaffold arranges the two panes. What the list contains, how an entry
is chosen and what the detail shows are the project's.

Use something else when:

| Need                                          | Use                                                                       |
| --------------------------------------------- | ------------------------------------------------------------------------- |
| Navigation beside a page                      | [`SidebarPage`](sidebar-page.md)                                          |
| A table whose rows open in place              | The tables package                                                        |
| The detail as a temporary panel over the list | Core [`Drawer`](../../core/components/drawer.md)                          |
| Two panes the user can resize                 | Not in the default scaffolds (D5); see [LY2](../README.md#open-questions) |

## Anatomy

| Part   | `data-ui`                 | Element                                               | Notes                                                                    |
| ------ | ------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------ |
| Root   | `list-detail-page`        | `<div>`                                               | The target element. The main landmark. A row.                            |
| List   | `list-detail-page.list`   | core `Tile`                                           | Holds `listTitle` and the `list` snippet. Scrolls.                       |
| Detail | `list-detail-page.detail` | core `Tile`                                           | Holds the back control, `detailTitle` and the `detail` snippet. Scrolls. |
| Back   | `list-detail-page.back`   | core `Link` with `backHref`, else a button; icon only | Compact viewport only, at the top of the detail pane.                    |
| Empty  | `list-detail-page.empty`  | `<div>`                                               | In the detail pane while no detail is open. Large screens only.          |

## API

### Types

```ts
type ListDetailPageCloseReason = "back";
```

### Props

Rest props go to the root.

| Prop          | Type                                     | Default | Notes                                                                                               |
| ------------- | ---------------------------------------- | ------- | --------------------------------------------------------------------------------------------------- |
| `open`        | `boolean`                                | `false` | Bindable. A detail is being shown. On a compact viewport it decides which pane is visible.          |
| `listTitle`   | `string \| Snippet`                      | —       | Heading of the list pane, and the page's `<h1>`.                                                    |
| `detailTitle` | `string \| Snippet`                      | —       | Heading of the detail pane.                                                                         |
| `backHref`    | `string`                                 | —       | Makes the back control a link to this address. Without it, the back control sets `open` to `false`. |
| `class`       | `ClassValue`                             | —       | Root.                                                                                               |
| `classes`     | parts: `list`, `detail`, `back`, `empty` | —       |                                                                                                     |
| `ref`         | `HTMLDivElement \| null`                 | `null`  | Bindable.                                                                                           |

### Snippets

Each works inline or as an attribute.

| Snippet  | Argument    | Notes                                                                                                                      |
| -------- | ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| `list`   | —           | Required. The entries to pick from.                                                                                        |
| `detail` | `{ close }` | Required. The chosen entry. Rendered while `open`. `close()` goes back to the list.                                        |
| `empty`  | —           | Optional. Shown in the detail pane while nothing is open. Default: a core `EmptyState` with `labels.listDetailPage.empty`. |

### Callbacks

| Callback       | Arguments                                       | Notes                                                           |
| -------------- | ----------------------------------------------- | --------------------------------------------------------------- |
| `onopenchange` | `(open, { reason: ListDetailPageCloseReason })` | The user went back to the list. Opening is done by the project. |

### Exported methods

None.

## Behavior

### Who opens a detail

The project does, by setting `open` when an entry is chosen. Two usual
ways:

- **State.** The list's entries set a selected id and `open`.
- **Routes.** Each entry is a link to its own route; `open` is derived
  from the route, and `backHref` points at the list's route. A
  [`NavList`](nav-list.md) works well as the list here, because its items
  already know which one is current.

### On a large screen

- List and detail side by side, the canvas gutter between them, both the
  full height of the scaffold, each scrolling its own content.
- The list's width is `--ui-list-detail-page-list-width`; the detail
  takes the rest.
- While `open` is `false`, the detail pane shows `empty`.
- No back control. Focus is not moved when a detail opens: a keyboard
  user stays in the list and can keep choosing.

### On a compact viewport

- One pane at a time: the list while `open` is `false`, the detail while
  it is `true`.
- A back control is shown at the top of the detail pane: before
  `detailTitle` when there is one, on a row of its own otherwise.
- The pane that is not shown stays mounted, so the list keeps its scroll
  position for the way back. It is inert and hidden from assistive
  technology.
- The change is a short slide from motion tokens (the detail comes in
  from the end, and leaves that way); none with reduced motion.
- **Focus.** When a detail opens, focus moves to the detail pane. Going
  back returns focus to the list entry that had it, or to the list pane
  if that entry is gone.
- `empty` is not shown: with nothing open, the list is the whole view.

### First paint

Follows [the first paint rule](../foundations.md#the-first-paint-on-a-small-screen):
both panes are in the server's markup and CSS shows one or both from the
viewport and `open`. A deep link to a detail on a phone renders the detail
pane straight away.

### Viewport changes

Growing past the compact breakpoint shows both panes; shrinking shows the
pane `open` selects. `open` itself is never changed by a resize.

## Keyboard

| Where                           | Key     | Action                 |
| ------------------------------- | ------- | ---------------------- |
| Back control (compact viewport) | `Enter` | Goes back to the list. |
| Back control, button form       | `Space` | The same.              |

Everything else belongs to the content. On a large screen, tab order is
the list, then the detail.

## Accessibility

- The root has the main landmark role and the frame's `mainId`
  ([foundations](../foundations.md#landmarks)).
- Each pane is a named region: by its title, or by
  `labels.listDetailPage.list` and `labels.listDetailPage.detail`.
- `listTitle` is the page's `<h1>`; `detailTitle` is an `<h2>`.
- The back control's name is `labels.listDetailPage.back`.
- On a compact viewport, moving focus to the detail pane is what tells a
  screen-reader user the view changed; the pane's name is announced.
- Marking the chosen entry in the list (`aria-current`) is the project's
  job; a `NavList` does it by itself.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="list-detail-page"`, `data-open`
(while a detail is open).

**Recipe** (`recipes.listDetailPage`): `base` (the row); `parts.list`,
`parts.detail`, `parts.back`, `parts.empty`. Surfaces are core's `tile`
recipe.

**Component tokens**: `--ui-list-detail-page-list-width`.

## Configuration

- `defaults.ListDetailPage` — default props.
- Labels: `labels.listDetailPage.list` ("List"), `detail` ("Details"),
  `back` ("Back to list"), `empty` ("Nothing selected").
- Icons: `chevronLeft`.

## Usage sketches

```svelte
<!-- State-driven -->
<ListDetailPage bind:open listTitle="Orders" detailTitle={selected?.id}>
  {#snippet list()}
    {#each orders as order (order.id)}
      <Button
        variant="ghost"
        onclick={() => {
          selectedId = order.id;
          open = true;
        }}
      >
        {order.id} · {order.customer}
      </Button>
    {/each}
  {/snippet}

  {#snippet detail()}
    <OrderDetails order={selected} />
  {/snippet}
</ListDetailPage>
```

```svelte
<!-- Route-driven: the list is navigation, the detail is the child route -->
<ListDetailPage
  open={page.params.id !== undefined}
  backHref="/app/orders"
  listTitle="Orders"
  empty={pickAnOrder}
>
  {#snippet list()}
    <NavList aria-label="Orders">
      {#each orders as order (order.id)}
        <NavItem href="/app/orders/{order.id}">{order.id}</NavItem>
      {/each}
    </NavList>
  {/snippet}

  {#snippet detail()}
    {@render children()}
  {/snippet}
</ListDetailPage>
```

## Decisions

- **Renamed from `ListDetail`.** Every scaffold ends in `Page`.
- **No resizable split.** v0 built this on `TileSplit` with a bindable
  pixel width, minimum, maximum and a collapsible list. Under D5 the list
  width is a token.
- **One pane at a time on compact viewports** (D4). v0 had no small-screen
  behavior.
- **`open` is the one piece of state**, and the project sets it. The
  scaffold cannot know what "an entry was chosen" means for the project's
  list, and with routes the state is the URL.
- **Back is a link when it can be.** With routes, a link survives a
  reload and a deep link; a history step does not.
- **The hidden pane stays mounted.** Losing the list's scroll position on
  every visit to a detail is the usual complaint about this pattern on
  phones.
- **Focus moves only on compact viewports**, where the view really
  changes. On a large screen both panes are visible and moving focus
  would interrupt someone working through the list.
- **Visible titles replace v0's `listLabel` and `detailLabel`**, which
  were invisible names for panes that then needed a visible heading
  anyway.
- **A default `empty`.** A blank pane on first load looks broken.

## Acceptance checklist

- [ ] Large screen: both panes at the token width and the remainder, each
      scrolling independently; `empty` shown while nothing is open.
- [ ] Compact viewport: list while closed, detail while open, with a back
      control.
- [ ] Back as a button sets `open` to `false` and fires `onopenchange`
      with `reason: "back"`; back as a link navigates to `backHref`.
- [ ] `open` binds both ways; a function binding can refuse going back.
- [ ] The list keeps its scroll position across a visit to a detail.
- [ ] The hidden pane is inert and out of the accessibility tree.
- [ ] Focus moves to the detail on opening and back to the originating
      entry on going back, on compact viewports only.
- [ ] Scripting disabled on a phone-sized viewport: one pane, the right
      one for `open`.
- [ ] Hydration causes no layout change and no warning.
- [ ] Resizing across the breakpoint never changes `open`.
- [ ] The root carries the main role and `mainId`; panes are named
      regions; `listTitle` is an `<h1>`.
- [ ] No movement with reduced motion.

## Open questions

| #    | Question                                                                                                     | Leaning                                                                                           |
| ---- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| LY20 | Should `Escape` in the detail pane go back on a compact viewport?                                            | No. It is not a layer; `Escape` belongs to the overlays and fields inside the detail.             |
| LY21 | Should the detail pane have a medium-width form (a wide overlay over the list) between the two arrangements? | No in 1.0. Two arrangements at one breakpoint are predictable; a third is a project's own layout. |
