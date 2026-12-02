# SidebarToggle

Status: In review · Tier 1.0 · Phase L3 · v0: new (each project hand-built
it)

## Purpose

The button that controls the sidebar of the
[`SidebarPage`](sidebar-page.md) it is inside: it collapses and expands
the sidebar on a large screen, and opens the sidebar drawer on a compact
viewport. `SidebarPage` renders one by itself; use this component to put
a toggle somewhere else.

Use something else when:

| Need                                         | Use                                                      |
| -------------------------------------------- | -------------------------------------------------------- |
| Opening a drawer that is not the sidebar     | Core `Drawer` with its `trigger`                         |
| Any other icon action                        | Core [`IconButton`](../../core/components/icon-button.md) |

## Anatomy

| Part | `data-ui`        | Element           | Notes                                              |
| ---- | ---------------- | ----------------- | -------------------------------------------------- |
| Root | `sidebar-toggle` | core `IconButton` | The target element. Its parts are the icon button's. |

## API

### Types

```ts
type SidebarToggleShowOn = "always" | "compact" | "wide";
```

### Props

Rest props go to the `IconButton`, including its `variant`, `tone` and
`size`.

| Prop     | Type                  | Default                    | Notes                                                                                   |
| -------- | --------------------- | -------------------------- | --------------------------------------------------------------------------------------- |
| `showOn` | `SidebarToggleShowOn` | `"always"`                 | Which viewports the button is shown on: all, compact only, or everything but compact.   |
| `label`  | `string`              | from config, by state      | The accessible name and tooltip. See [Accessibility](#accessibility).                   |
| `class`  | `ClassValue`          | —                          | Root.                                                                                   |
| `ref`    | `HTMLButtonElement \| null` | `null`               | Bindable.                                                                               |

### Snippets

None.

### Callbacks

None of its own. The state it changes is reported by the `SidebarPage`
(`oncollapsedchange`, `onopenchange`). Native handlers pass through.

### Exported methods

None.

## Behavior

- **Finds its sidebar through context.** It works anywhere inside a
  `SidebarPage`: in the sidebar, in the main area, in a header or page
  header placed there. Outside one it renders nothing and warns in
  development.
- **On a large screen** it toggles `collapsed`. If the `SidebarPage` is
  not `collapsible`, the button is not rendered there.
- **On a compact viewport** it opens the sidebar drawer
  (`reason: "trigger"`). The drawer covers the page, so the same button
  is not reachable while it is open; the drawer's own controls close it.
- **`showOn`** is applied with CSS, so the right buttons are visible in
  the server's markup
  ([first paint](../foundations.md#the-first-paint-on-a-small-screen)).
  A hidden toggle is out of the tab order and the accessibility tree.
- **Icon.** `sidebar` on a large screen, `menu` on a compact viewport.
  Both are rendered and CSS shows the one that applies, so server and
  client markup match.
- **Before hydration** on a compact viewport the button is visible and
  inert.
- **Several toggles** inside one `SidebarPage` all control the same
  sidebar and stay in step.

## Keyboard

| Key                | Action                                                        |
| ------------------ | ------------------------------------------------------------- |
| `Enter`, `Space`   | Toggles the sidebar, or opens the drawer.                     |
| `Tab`, `Shift+Tab` | Moves focus to and from the button.                           |

## Accessibility

- A native button; follows the disclosure pattern.
- `aria-expanded`: on a large screen, `true` while the sidebar is
  expanded; on a compact viewport, `true` while the drawer is open.
- `aria-controls` points at the sidebar, or at the drawer while it is
  open.
- The name says what activating it will do, from config:
  `labels.sidebarToggle.collapse`, `.expand`, or `.open`. A `label` prop
  replaces all three with one fixed name; `aria-expanded` then carries the
  state.
- The name is shown as a tooltip, as on every `IconButton`.
- Focus stays on the button when the sidebar collapses or expands. When
  the drawer closes, focus returns to the toggle that opened it.

## Forms

None. It is `type="button"`.

## Styling hooks

**Attributes on the root**: `data-ui="sidebar-toggle"`, `data-show-on`,
plus the icon button's own.

**Recipe**: none of its own; it is skinned as an `IconButton`
(`variant="ghost"` by default).

**Component tokens**: none.

## Configuration

- `defaults.SidebarToggle` — default props (`showOn`, and the
  `IconButton` props).
- Labels: `labels.sidebarToggle.collapse` ("Collapse navigation"),
  `expand` ("Expand navigation"), `open` ("Open navigation").
- Icons: `sidebar`, `menu` (added by this package).

## Usage sketches

```svelte
<!-- In a header inside the SidebarPage, for small screens only -->
<Header title="Cellar Ops">
  {#snippet leading()}
    <SidebarToggle showOn="compact" />
  {/snippet}
</Header>
```

```svelte
<!-- In a page header, always visible -->
<PageHeader title="Inventory">
  {#snippet leading()}<SidebarToggle />{/snippet}
</PageHeader>
```

## Decisions

- **A component instead of a recipe in the docs.** v0's playground
  repeated the same button, with the same state-dependent classes and
  ARIA, in every layout that had a sidebar.
- **Context, not props.** It has one job and one possible target; wiring
  it by hand is the boilerplate this removes.
- **Only inside a `SidebarPage`.** The reason is in
  [LY3](../README.md#open-questions): a toggle above the scaffold cannot
  be right in server-rendered markup.
- **`showOn` is an enumeration applied in CSS**, so visibility per
  viewport needs no script and never flashes.
- **The name describes the action**, so a screen-reader user hears
  "Collapse navigation" and not a bare "Toggle".
- **Built on `IconButton`.** v0 used a `Button` with padding overrides.

## Acceptance checklist

- [ ] Inside a `SidebarPage`: collapses and expands on a large screen,
      opens the drawer on a compact viewport.
- [ ] Outside one: renders nothing, warns in development.
- [ ] `showOn` hides and shows by viewport with scripting disabled; a
      hidden toggle is not focusable.
- [ ] The icon matches the viewport on first paint and after hydration.
- [ ] `aria-expanded`, `aria-controls` and the name follow the state.
- [ ] Not rendered on a large screen when the page is not `collapsible`.
- [ ] Two toggles in one page stay in step.
- [ ] Focus returns to the toggle that opened the drawer.
- [ ] `variant`, `size` and other `IconButton` props are forwarded.

## Open questions

None.
