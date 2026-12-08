# SidebarToggle

Status: Built (2026-12-08) · Tier 1.0 · Phase L3 · v0: new (each project
hand-built it)

## Purpose

The button that controls the sidebar of the
[`SidebarPage`](sidebar-page.md) it is inside: it collapses and expands
the sidebar on a large screen, and opens the sidebar drawer on a compact
viewport. `SidebarPage` renders one by itself; use this component to put
a toggle somewhere else.

Use something else when:

| Need                                     | Use                                                       |
| ---------------------------------------- | --------------------------------------------------------- |
| Opening a drawer that is not the sidebar | Core `Drawer` with its `trigger`                          |
| Any other icon action                    | Core [`IconButton`](../../core/components/icon-button.md) |

## Anatomy

| Part    | `data-ui`        | Element           | Notes                                                                    |
| ------- | ---------------- | ----------------- | ------------------------------------------------------------------------ |
| Root    | `sidebar-toggle` | core `IconButton` | The target element. Its parts are the icon button's.                     |
| Wide    | not marked       | the icon          | The `sidebar` icon, shown on a large screen. Styled by `parts.wide`.     |
| Compact | not marked       | the icon          | The `menu` icon, shown on a compact viewport. Styled by `parts.compact`. |

## API

### Types

```ts
type SidebarToggleShowOn = "always" | "compact" | "wide";
```

### Props

Rest props go to the `IconButton`, including its `variant`, `tone`,
`size` and `tooltip`. Its `icon` and `loading` are not taken: the icon is
the toggle's own, and a toggle has nothing to wait for.

| Prop     | Type                        | Default               | Notes                                                                                 |
| -------- | --------------------------- | --------------------- | ------------------------------------------------------------------------------------- |
| `showOn` | `SidebarToggleShowOn`       | `"always"`            | Which viewports the button is shown on: all, compact only, or everything but compact. |
| `label`  | `string`                    | from config, by state | The accessible name and tooltip. See [Accessibility](#accessibility).                 |
| `class`  | `ClassValue`                | —                     | Root.                                                                                 |
| `ref`    | `HTMLButtonElement \| null` | —                     | Bindable.                                                                             |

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
  not `collapsible`, the button is not shown there: one that is shown
  `always` is shown on a compact viewport alone (`data-show-on` says
  `compact`), and one for `wide` is not rendered.
- **On a compact viewport** it opens the sidebar drawer
  (`reason: "trigger"`). The drawer covers the page, so the same button
  is not reachable while it is open; the drawer's own controls close it.
  A toggle that stands in the sidebar itself is seen in the open drawer:
  it says that it collapses, and a press closes the drawer
  (`reason: "trigger"`).
- **`showOn`** is applied with CSS, so the right buttons are visible in
  the server's markup
  ([first paint](../foundations.md#the-first-paint-on-a-small-screen)).
  A hidden toggle is out of the tab order and the accessibility tree.
- **Icon.** `sidebar` on a large screen, `menu` on a compact viewport.
  Both are rendered and CSS shows the one that applies, so server and
  client markup match. The picture of a sidebar has it on the left; for a
  sidebar on the right it is turned over.
- **Before hydration** the button is visible and does nothing: it is a
  button without a script, and has no disabled mark. One that every
  viewport shows is named for a large screen until then.
- **A press gives it the focus**, where the browser gave it to nothing
  (Safari). The drawer returns the focus to what had it.
- **Several toggles** inside one `SidebarPage` all control the same
  sidebar and stay in step.

## Keyboard

| Key                | Action                                    |
| ------------------ | ----------------------------------------- |
| `Enter`, `Space`   | Toggles the sidebar, or opens the drawer. |
| `Tab`, `Shift+Tab` | Moves focus to and from the button.       |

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

**Attributes on the root**: `data-ui="sidebar-toggle"`, `data-show-on`
(the viewports it is shown on, after the page had its say), plus the
icon button's own.

**Recipe** (`recipes.sidebarToggle`): `base` (which viewports show it, by
`data-show-on`); `parts.wide` and `parts.compact` (which viewport shows
each icon); `parts.mirrored` (the picture turned over). Everything else
is the `IconButton`'s (`variant="ghost"` by default).

**Component tokens**: none.

## Configuration

- `defaults.SidebarToggle` — default props (`showOn`, `variant`, `tone`,
  `size`, `tooltip`).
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
- **A recipe after all** (built). The spec had none. Which viewports
  show the button and which icon each shows are classes, and classes
  come from a recipe, where a project can reach them.
- **One icon component that draws both pictures** (built). An
  `IconButton` takes one icon. The toggle hands it a component of its
  own, which passes what it is given on to the two icons of config.
- **The page has the last word on `showOn`** (built). A toggle the
  project wrote `always` would collapse nothing on a large screen of a
  page that is not `collapsible`, and would be a button that does
  nothing there.
- **The names are three, and "collapse" serves the open drawer** (built).
  The only toggle seen while the drawer is open is one the project put
  in the sidebar. A fourth label for that case alone was not added.

## Acceptance checklist

- [x] Inside a `SidebarPage`: collapses and expands on a large screen,
      opens the drawer on a compact viewport.
- [x] Outside one: renders nothing, warns in development.
- [x] `showOn` hides and shows by viewport with scripting disabled; a
      hidden toggle is not focusable. The style is tested in the
      browsers and the classes in the server's markup; scripting off was
      checked against the playground.
- [x] The icon matches the viewport on first paint and after hydration.
- [x] `aria-expanded`, `aria-controls` and the name follow the state.
      NVDA and VoiceOver say "Collapse navigation, expanded" and, after
      `Enter`, "Expand navigation, collapsed".
- [x] Not rendered on a large screen when the page is not `collapsible`.
- [x] Two toggles in one page stay in step.
- [x] Focus returns to the toggle that opened the drawer, in Safari too:
      a press by script, which focuses nothing in any browser, is the
      test, and the simulator presses with a finger.
- [x] `variant`, `size` and other `IconButton` props are forwarded.

## Open questions

None.
