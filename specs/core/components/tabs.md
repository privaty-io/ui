# Tabs

Status: Built (2026-12-03) · Tier 1.0 · Phase 4 · v0: new

## Purpose

Switch between panels of content that share one place on the page:
"Details", "History", "Settings" for the same record. One panel is visible
at a time.

Two components: `Tabs`, and one `Tab` per tab. A `Tab` holds both its
label and its panel, so the two cannot get out of step.

Use something else when:

| Need                                     | Use                                                                                                                   |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Moving between pages or routes           | Navigation in `@privaty/ui-layouts`. Tabs that change the URL are links in a navigation landmark, not this component. |
| Choosing a value (a period, a view mode) | `SegmentedControl`                                                                                                    |
| Sections that can all be open at once    | `Collapsible`, `Accordion`                                                                                            |
| Steps that must be done in order         | `Stepper`                                                                                                             |

## Anatomy

| Component | Part      | `data-ui`        | Element    | Notes                                                               |
| --------- | --------- | ---------------- | ---------- | ------------------------------------------------------------------- |
| `Tabs`    | Root      | `tabs`           | `<div>`    | Wraps the list and the panels. Takes `class`.                       |
| `Tabs`    | List      | `tabs.list`      | `<div>`    | The row (or column) of tabs. The target element of `Tabs`.          |
| `Tabs`    | Indicator | `tabs.indicator` | `<span>`   | Marks the selected tab. Decorative.                                 |
| `Tab`     | Root      | `tab`            | `<button>` | The tab in the list. The target element of `Tab`.                   |
| `Tab`     | Icon      | `tab.icon`       | wrapper    | The `icon`. Decorative.                                             |
| `Tab`     | Label     | `tab.label`      | `<span>`   | The `label`.                                                        |
| `Tab`     | Panel     | `tab.panel`      | `<div>`    | Holds the tab's `children`. Rendered after the list, not inside it. |

The indicator is one element that is moved to the selected tab. Until it
has been measured, on a server and before the page has hydrated, the
selected tab draws the same shape itself.

## API

### Types

```ts
type TabsVariant = "line" | "pill";
type TabsActivation = "automatic" | "manual";
```

`TabsVariant` is the keys of the extendable interface `TabsVariants`
([recipes](../foundations/recipes.md#typing-an-extension)).

### `Tabs`

Rest props go to the list, so `aria-label` and `aria-labelledby` name the
tab list. An `id` goes to the list as well, and the ids of the tabs and
the panels are made from it.

| Prop          | Type                       | Default        | Notes                                                                                                  |
| ------------- | -------------------------- | -------------- | ------------------------------------------------------------------------------------------------------ |
| `value`       | `Key \| null`              | `null`         | Bindable. The `value` of the selected tab. `null` means the first enabled tab.                         |
| `orientation` | `Orientation`              | `"horizontal"` | `vertical` puts the list beside the panels.                                                            |
| `variant`     | `TabsVariant`              | `"line"`       | `line`: text with an underline on the selected tab. `pill`: the selected tab is filled.                |
| `activation`  | `TabsActivation`           | `"automatic"`  | `automatic`: arrowing to a tab selects it. `manual`: arrowing moves focus; `Enter` or `Space` selects. |
| `size`        | `Size`                     | from density   | Height of the tabs.                                                                                    |
| `keepMounted` | `boolean`                  | `false`        | Keep every panel mounted, hiding the inactive ones.                                                    |
| `children`    | `Snippet`                  | required       | The `Tab` components.                                                                                  |
| `class`       | `ClassValue`               | —              | Root.                                                                                                  |
| `classes`     | parts: `list`, `indicator` | —              |                                                                                                        |
| `ref`         | `HTMLDivElement \| null`   | `null`         | Bindable. The list.                                                                                    |

| Callback        | Arguments     | Notes                     |
| --------------- | ------------- | ------------------------- |
| `onvaluechange` | `(value, {})` | User-caused changes only. |

`Tabs` is not a form control, so it has no `onvaluecommit`, `name` or
`defaultValue`.

### `Tab`

Rest props go to the tab `<button>`. The props type extends
`HTMLButtonAttributes`, minus `value` (redefined: ours identifies the tab;
it is not the button's form value) and minus `id`, which the component
writes: the panel is named by it.

| Prop       | Type                            | Default  | Notes                                          |
| ---------- | ------------------------------- | -------- | ---------------------------------------------- |
| `value`    | `Key`                           | required | Identifies the tab within its `Tabs`. Unique.  |
| `label`    | `string \| Snippet`             | required | The tab's text.                                |
| `icon`     | `IconSource`                    | —        | Leading icon.                                  |
| `disabled` | `boolean`                       | `false`  | Cannot be selected; skipped by the arrow keys. |
| `children` | `Snippet`                       | required | The panel's content.                           |
| `class`    | `ClassValue`                    | —        | The tab button.                                |
| `classes`  | parts: `icon`, `label`, `panel` | —        |                                                |
| `ref`      | `HTMLButtonElement \| null`     | `null`   | Bindable. The tab button.                      |

### Snippets

`children` on both, as above. `Tab`'s `label` accepts a snippet for a
label that needs more than text (a count next to it).

### Exported methods

None.

## Behavior

### Selection

- Exactly one tab is selected. Pressing a tab selects it and shows its
  panel.
- **No `value`, or a `value` that matches no enabled tab**: the first
  enabled tab is shown as selected. The prop is not rewritten; it changes
  when the user picks a tab. A `value` that names a disabled tab, and a
  selected tab that becomes disabled, are the same case.
- When no tab is enabled, none is selected and no panel is shown.
- With the keyboard, `activation` decides whether moving to a tab selects
  it (`automatic`) or only focuses it (`manual`). Use `manual` when showing
  a panel is expensive.
- A disabled tab is dimmed, cannot be selected, and is skipped by the
  arrow keys.
- When the selected tab is removed, the rule above applies: the first
  enabled tab is shown.
- Tabs appear in document order, including tabs added or removed later.
- A `Tab` outside a `Tabs` renders nothing and warns in development.
  Duplicate `value`s warn; the first wins.

### How one `Tab` renders in two places

A `Tab` produces its button inside the list and its panel after the list.
Having each `Tab` register with its parent as it is created is not enough:
during a server render the parent would have no tabs yet when it renders
the list, and the result is wrong markup (no list, or more than one
selected tab). The plan is instead:

- `Tabs` renders its `children` in several passes within one render: one
  to collect the tabs (their `value`, `disabled` and order), one to render
  the tab buttons into the list, one to render the panels. The server
  produces complete, correct markup in a single render, with exactly one
  tab selected.
- Each `Tab` is therefore instantiated once per pass. Nothing about a
  `Tab` may depend on being created exactly once.
- The ids that link a tab and its panel (`aria-controls`,
  `aria-labelledby`) are derived from the `Tabs` id and the tab's `value`,
  not from an id generated per `Tab` instance, which would differ between
  passes. This is one more reason `value`s must be unique.
- `ref`, rest props and attachments on a `Tab` apply in the pass that
  renders its button. A tab's `children` are rendered only in the panel
  pass, and only for the panel that is mounted.
- Tabs inserted later in the browser take their place by their position
  in the DOM. The pass that collects the tabs meets a later tab last, so
  the order it knows them in is put right from where their buttons stand
  in the list, whenever the list's content changes.
- Two values are the same tab when they are the same written as text, `1`
  and `"1"` too: an id is made of the text. `Tabs.value` is compared as it
  is, so `1` does not select the tab `"1"`.

This is what is built (TB3).

### Panels

- Only the selected tab's panel is mounted. Leaving a tab unmounts its
  panel, so inner state is lost and loading work is not done for panels
  nobody opens.
- With `keepMounted`, every panel is mounted from the start and the
  inactive ones are hidden: not visible, not focusable, not in the
  accessibility tree. Inner state survives switching.
- A panel is a tab stop while nothing inside it is one. It watches its
  content for that, so a control that arrives later takes the stop over.
  A server cannot know what the panel holds and writes it as a stop.
- Panels switch without a transition. The indicator moves from the
  previous tab to the new one using motion tokens; no movement with
  reduced motion.
- The panel sits after the list in the tab order.

### Overflow

- Tabs never wrap and labels are never cut off.
- A list that does not fit scrolls along its axis, with a fade at each
  clipped edge. It can be scrolled by touch, trackpad and wheel. It has no
  scrollbar. A vertical list has less room than it needs only where the
  `Tabs` was given a height.
- The list is a scroller only while the tabs do not fit, and only then does
  it clip: in that state the hit area of a tab is the tab itself.
- The selected tab is scrolled into view when the tabs mount and when the
  selection changes; the focused tab is always scrolled into view.

### Small screens and touch

- No change of presentation; the list scrolls as above.
- Tabs have a hit area of at least 44 px on coarse pointers.
- Swiping the panel does not change tabs: panels may contain their own
  horizontal scrolling.

## Keyboard

Follows the ARIA "tabs" pattern. The list is one tab stop; arrow keys wrap
([collection engine](../engines/collection.md#navigation)).

**Focus on a tab**

| Key                                    | Action                                                                                         |
| -------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `ArrowRight`, `ArrowLeft` (horizontal) | Next or previous enabled tab. Wraps. Selects it when `activation="automatic"`.                 |
| `ArrowDown`, `ArrowUp` (vertical)      | The same, for a vertical list.                                                                 |
| `Home`, `End`                          | First or last enabled tab. Selects it when `activation="automatic"`.                           |
| `Enter`, `Space`                       | Selects the focused tab (`manual`). Nothing to do in `automatic`.                              |
| `Tab`                                  | Moves into the panel: to its first focusable element, or to the panel itself when it has none. |
| `Shift+Tab`                            | Leaves the tab list backward.                                                                  |

In a horizontal list the up and down arrows do nothing, so the page can
still be scrolled with them; in a vertical list left and right do nothing.
Where text runs from right to left, `ArrowLeft` and `ArrowRight` change
places.

While focus is on a tab, that tab is the one tab stop of the list, the
selected one or not: `Tab` then leaves the list from it and reaches the
panel. Once focus has left the list the selected tab is the stop again.

**Focus in the panel**

| Key         | Action                                                            |
| ----------- | ----------------------------------------------------------------- |
| `Shift+Tab` | From the first element in the panel, returns to the selected tab. |

## Accessibility

- The list has `role="tablist"` and `aria-orientation`. It should be named
  with `aria-label` or `aria-labelledby` when the page has more than one
  tab list or the purpose is not clear from context.
- Each tab has `role="tab"`, `aria-selected`, and `aria-controls` pointing
  at its panel while the panel is mounted. Only the selected tab is in the
  tab order.
- Each panel has `role="tabpanel"` and is named by its tab
  (`aria-labelledby`). A panel with no focusable content is itself
  focusable, so keyboard users can reach and scroll it.
- A disabled tab has `aria-disabled` and stays in the accessibility tree.
- Icons and the indicator are hidden from assistive technology. A tab with
  an icon and no visible text needs a text `label` rendered visually
  hidden.
- The selected tab is marked by more than color: the indicator is a
  shape, and keeps a boundary in forced-colors mode.

## Forms

None. Controls inside a panel belong to whatever form contains them.
Controls in an unmounted panel are not in the DOM and are not submitted;
a form spread over several tabs needs `keepMounted`.

## Styling hooks

**Attributes**: on the root `data-ui="tabs"`, `data-orientation`,
`data-variant`, `data-size` when set, and `data-indicator` once the
indicator stands at the selected tab. On the list `data-scrolls` while the
tabs do not fit, with `data-overflow-left` and the like for an edge with
more beyond it. On tabs `aria-selected`, `aria-disabled`. Inactive panels
kept by `keepMounted` carry the native `hidden` attribute. The indicator
is placed and sized by `--ui-indicator-x`, `--ui-indicator-y`,
`--ui-indicator-width` and `--ui-indicator-height`, which the component
writes on it.

What a part looks like in a variant and an orientation it reads off the
root's attributes. A variant a project adds has its classes on the root,
and the parts in their plain look; it styles them from there.

**Recipes**:

| Recipe         | Keys                                                                                                                          |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `recipes.tabs` | `base`; `sizes.sm` / `md` / `lg`; `variants.line` / `pill`; `orientations.horizontal` / `vertical`; `parts.list`, `indicator` |
| `recipes.tab`  | `base`; `parts.icon`, `label`, `panel`                                                                                        |

Shared recipes: `pressable` for the tabs' hover, pressed and focus-ring
behavior.

**Component tokens**: `--ui-tabs-gap` (between tabs, `0.25rem`),
`--ui-tabs-indicator-size` (thickness of the line, `2px`),
`--ui-tabs-panel-padding` (between the list and the panel, `1rem`).

## Configuration

- `defaults.Tabs` — `orientation`, `variant`, `activation`, `size`,
  `keepMounted`.
- Labels: none.
- Icons: none.

## Usage sketches

```svelte
<Tabs bind:value={tab} aria-label="Order">
  <Tab value="details" label="Details">
    <OrderDetails {order} />
  </Tab>
  <Tab value="history" label="History" icon={ClockIcon}>
    <OrderHistory {order} />
  </Tab>
  <Tab value="invoices" label="Invoices" disabled={!order.invoiced}>
    <OrderInvoices {order} />
  </Tab>
</Tabs>
```

```svelte
<!-- A label that needs more than text: snippet as an attribute -->
{#snippet issuesLabel()}
  Issues <Badge tone="critical">{issues.length}</Badge>
{/snippet}

<Tabs orientation="vertical" variant="pill" activation="manual" keepMounted>
  <Tab value="general" label="General">…</Tab>
  <Tab value="issues" label={issuesLabel}>…</Tab>
</Tabs>
```

## Decisions

- **One `Tab` holds the label and the panel.** The usual four-part
  structure (list, trigger, panel, plus matching ids on each) lets a tab
  and its panel drift apart and is mostly boilerplate. The consumer still
  authors the structure, which is why this is child components and not a
  data prop (D2).
- **Several passes over `children`, not registration.** Registration in
  document order works in the browser but gives the parent nothing during
  a server render. Rendering the children once per job is what yields
  correct markup in one server pass; the price is that a `Tab` is
  instantiated more than once and ids come from `value`.
- **`value` identifies tabs**, following the conventions' rule for items
  of a set, and `Tabs.value` is the selected one.
- **`null` means the first enabled tab** instead of "no tab". A tab set
  with nothing selected shows an empty box. The prop is not written on
  mount, so server and client agree and a consumer's state is not changed
  behind its back.
- **Automatic activation by default**, as the ARIA pattern recommends when
  panels show instantly. `manual` is one prop away.
- **`activation` is new vocabulary**: an enumeration, because it names a
  mode and not a feature to switch on.
- **Inactive panels are unmounted by default**, like closed overlays:
  they cost nothing and leave no hidden focusable elements. `keepMounted`
  is the same opt-out with the same name.
- **`keepMounted` mounts everything at once**, not lazily on first visit.
  One rule is easier to reason about, and the main use (a form across
  tabs) needs every panel in the DOM from the start.
- **Rest props go to the list**, not the root, so the tab list can be
  named with `aria-label` the same way a `Popover` panel is.
- **No typeahead.** The tabs pattern has none.
- **Route tabs are navigation.** `role="tab"` on a link promises a panel
  on the same page. Tabs that change the URL are links with
  `aria-current`, and belong to the layouts package.
- **The list scrolls when it overflows.** Wrapping breaks the line
  variant, and collapsing tabs into a menu hides them.

Corrections made while building (D30):

- **The several passes hold up** (TB3). `Tabs` renders its children three
  times: to learn which tabs there are, for the buttons, and for the
  panels. Each run is inside a small internal component that says by
  context which it is. A server writes the list and the selected panel in
  one render with one tab selected; the page hydrates without a warning;
  tabs come and go.
- **Which tab shows is asked, not kept.** It is worked out from the tabs
  and `value` wherever it is read. A server works a derived value out
  once, and would keep an answer from before the tabs were known.
- **A later tab is met last** by the collecting pass, wherever it is
  written. The order is taken from the list in the page.
- **Ids are made of the `Tabs` id and the value as text**, percent-encoded:
  `aria-controls` is a list of ids, and a space in a value would make two
  of one.
- **`Tab` takes no `id`**, and the `id` of `Tabs` goes to the list.
- **The panel finds out whether it holds a tab stop** by watching its
  content, as React Aria does. The alternative, a panel that is always a
  stop, puts a stop before every panel's first control.
- **The focused tab is the one stop while focus is in the list.** With
  `manual` activation the selected tab may stand after the focused one,
  and `Tab` would go to it and not to the panel.
- **The line is a border of the list** and the indicator stands on it,
  inside the list. An indicator that covered the border would be cut off
  when the list scrolls and clips.
- **The focus ring of a tab and of a panel is drawn inside it**, where a
  list that scrolls, and whatever is around the panel, cannot cut it.
- **A tab is not natively disabled.** It says `aria-disabled`, stays what
  a screen reader finds, and refuses the press that would focus it.
- **The indicator and the scrolling are those of `SegmentedControl`**, in
  `collection/indicator.ts`, which now works along either axis.
- **A tab with an icon alone** hides its label with
  `classes={{ label: "sr-only" }}`. There is no prop for it.
- **The second of two tabs with one value renders nothing**, in the list
  and as a panel. The warning comes in the browser.

Not verified, and why:

- **A screen reader.** Roles, names and states were read as Playwright
  works them out from the page, in the three browsers. No screen reader has
  read them.
- **A phone.** The hit area on a coarse pointer and a tap were tried with
  Chromium's emulation. Scrolling the list with a finger was not tried.
- **The declaration of a project's variant.** A variant added in config
  renders. Naming it in `TabsVariants` is not exercised by a test: it
  would widen the type for the whole package's check.

## Acceptance checklist

- [x] The list renders one tab per `Tab`, in document order, and the
      selected tab's panel after it.
- [x] `bind:value` works both ways; `onvaluechange` fires for user changes
      only.
- [x] No `value`, and an unmatched `value`, show the first enabled tab
      without writing the prop.
- [x] Every row of the key tables behaves as written in both orientations
      and both activation modes; wrapping; disabled tabs skipped.
- [x] `Tab` moves from the selected tab into the panel; a panel with no
      focusable content is itself a tab stop.
- [x] Inactive panels are unmounted by default; with `keepMounted` they
      stay mounted, hidden, unfocusable and out of the accessibility
      tree, and keep their state.
- [x] Tabs added and removed at runtime appear in the right order;
      removing the selected tab falls back to the first enabled one.
- [x] Overflow scrolls; the selected and the focused tab are scrolled into
      view; nothing wraps.
- [ ] Roles, `aria-selected`, `aria-controls` and `aria-labelledby` match the
      Accessibility section, checked with a screen reader in each supported
      browser.
      They match as Playwright works them out from the page in each browser.
      Heard on GitHub's runners on 2026-12-05, under VoiceOver with WebKit and
      NVDA with Chromium and with Firefox: the list by its name, each tab as
      selected with its place ("History, tab, selected, 2 of 4"), and from
      NVDA the panel by its tab's name as `Tab` goes into it ("Notes, property
      page"). What VoiceOver says of the panel was not caught.
- [x] The indicator moves between tabs; no movement with reduced motion;
      visible in forced-colors mode.
- [x] Both variants, both orientations, all sizes; light and dark; both
      densities.
- [x] Server-renders the list and the selected panel in one render, with
      exactly one tab marked selected and every `aria-controls` /
      `aria-labelledby` pair resolving, and hydrates without warnings.
- [x] A tab inserted in the middle at runtime appears at that position in
      the list and in the arrow-key order.
- [x] A project-added variant renders and type-checks. (Renders. The
      declaration was checked once against the built declarations of the
      package, for `ButtonVariants`, `BadgeTones` and `TabsVariants`: with it
      the new value is taken, without it refused. No test repeats that: a
      declaration widens the type for the whole program it is in.)

## Open questions

| #   | Question                                                                                                          | Leaning                                                                                              |
| --- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| TB1 | Should the list row take extra content at its end (an "Add" button, a filter)?                                    | Not in 1.0. Put it beside the `Tabs` in the layout; add a `trailing` snippet if that proves awkward. |
| TB2 | Closable and reorderable tabs?                                                                                    | No. That is document-tab behavior, close to the window management D5 rules out.                      |
| TB3 | Does rendering `children` in several passes hold up in phase 4 (server markup, hydration, tabs added at runtime)? | Resolved: it holds up, and is what is built. See the Decisions.                                      |
