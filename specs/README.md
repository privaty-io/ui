# Privaty UI v1 — specifications

The v1 rewrite is spec-first. These documents say what gets built, what every
component is called and how it behaves, before any library code exists. They
are also the tracker: one place to see what to build next and how far along
we are.

Branch `v1-rewrite` · started 2026-12-01 · no library code is written for a
component until its spec is approved.

## Where we are

| #   | Step                                                                                           | State                                                                        |
| --- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 1   | Ground rules agreed (see [Decisions](#decisions-so-far))                                       | Done                                                                         |
| 2   | Checkpoint: shared conventions, core catalogue, theming direction, three example specs         | Approved 2026-12-01                                                          |
| 3   | Core specs: foundations, engines, every component in the [catalogue](core/README.md#catalogue) | Written and reviewed                                                         |
| 4   | `@privaty/ui-forms` spec ([forms/](forms/README.md))                                           | Written, rewritten to the API-first model (D26), reviewed                    |
| 5   | `@privaty/ui-tables` spec ([tables/](tables/README.md))                                        | Written, restructured without query (D28), reviewed                          |
| 6   | `@privaty/ui-layouts` spec ([layouts/](layouts/README.md))                                     | Written and reviewed                                                         |
| 7   | `@privaty/query` spec ([query/](query/README.md))                                              | Written and reviewed; stays here until its own project starts (D29)          |
| 8   | `@privaty/ui-query` spec ([query-ui/](query-ui/README.md))                                     | Written and reviewed (D28)                                                   |
| 9   | [Adversarial review](#the-adversarial-review) of the whole set, fixes applied                  | Done 2026-12-01                                                              |
| 10  | The [open decisions](#open-decisions) raised by the writing and the review are settled         | Done 2026-12-01 (D19–D29)                                                    |
| 11  | The specs are approved                                                                         | Done 2026-12-02 (D30)                                                        |
| 12  | Build, following the [build phases](core/README.md#build-phases)                               | **In progress**: [the 55 components of core tier 1.0 built](#build-progress) |

## Documents

| Document                               | What it holds                                                                                                                         | Status    |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| [conventions.md](conventions.md)       | The rules every component in every library follows                                                                                    | Approved  |
| [core/README.md](core/README.md)       | Core scope, the full component catalogue, tiers, build order, renames from v0                                                         | Approved  |
| [core/foundations/](core/foundations/) | Theming, tokens, recipes, config, theme switching, density, utilities (7 files)                                                       | Approved  |
| [core/engines/](core/engines/)         | The shared machinery several components depend on (11 files)                                                                          | Approved  |
| [core/components/](core/components/)   | One spec per component (71 files: the 55 of tier 1.0, the 15 of tier 1.x, and the outlines of the 13 later ones in one file)          | Approved  |
| [forms/](forms/README.md)              | `@privaty/ui-forms`: form state, validation, wiring controls to a form; the API-first way to submit and the SvelteKit one (13 files)  | Approved  |
| [tables/](tables/README.md)            | `@privaty/ui-tables`: tables, sorting, paging, row editing (6 files)                                                                  | Approved  |
| [layouts/](layouts/README.md)          | `@privaty/ui-layouts`: frame, navigation, page scaffolds (14 files)                                                                   | Approved  |
| [query-ui/](query-ui/README.md)        | `@privaty/ui-query`: the filter bar, search and the query state of a list (3 files)                                                   | Approved  |
| [query/](query/README.md)              | `@privaty/query`: the engine. Definition API, wire format, converters (5 files). Not UI; becomes its own project when building starts | Approved  |
| [open-questions.md](open-questions.md) | Index of every open question in every spec, each with its leaning                                                                     | Generated |

Status values: `Not started` → `Draft` → `In review` → `Approved` → `Built`.
`Outline` marks the later-tier components in
[core/components/later.md](core/components/later.md). The per-component
status lives in each package's catalogue table.

## Decisions so far

Settled on 2026-12-01. Changing one of these means revisiting the
specs that depend on it.

| #   | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | **Stack stays**: Svelte 5 and Tailwind v4. Everything else — naming, APIs, theming architecture, visual details — is open for redesign.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| D2  | **Props first.** One component per control, configured by props and bindings. Snippets customize rendering. Named child components only where the consumer inherently authors the structure (tabs, menus, accordions).                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| D3  | **Snippets are the escape hatch, and work both ways.** Every snippet prop can be written inline inside the component or passed as an attribute. Common customization is covered by plain props and option data, not snippets.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| D4  | **Custom popups everywhere, fully responsive.** No browser-drawn pickers, select popups or validation bubbles on any device. On small screens popups adapt (bottom sheets) instead of falling back to native controls.                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| D5  | **Tiling is a look, not a window manager.** Keep the padding and the separation of surfaces. No popout windows, minimize, docking or rearranging. This area is deliberately low priority.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| D6  | **Theming gets much more customizable for end projects.** The architecture is open; the direction is that a project can restyle the library without forking it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| D7  | **Core first.** Core is specced as a complete, standalone library before any other package is considered. Order afterwards: forms, tables, layouts, query.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| D8  | **Spec before code**, with a review checkpoint after the conventions, the catalogue and three example specs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| D9  | **The renames from v0 are accepted** (was Q1): `Input`→`TextInput`, `Modal`→`Dialog`, the inline `DatePicker`→`Calendar`, `FieldFrame`→`Field`, and the rest of the [renames table](core/README.md#renames-from-v0).                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| D10 | **The 1.0 cut stands** (was Q2): the 49 components marked 1.0 in the [catalogue](core/README.md#catalogue).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| D11 | **Floating labels stay** (was Q3). Every control with a box supports them. A control whose box always shows something (date and time controls) keeps the label in its floated position permanently. Controls without a box fall back to their normal placement. The marker travels with the label, which also gives dense layouts such as table cells a visible required indicator. See [conventions §8](conventions.md#label-placement).                                                                                                                                                                                                                  |
| D12 | **Resizable split panes stay as a late, low-priority item** (was Q4).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| D13 | **Change callbacks are `on<prop>change`**, one per bindable prop, lowercase like DOM handlers (was Q5).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| D14 | **"Nothing selected" is `null`** for non-text controls and `""` for text controls (was Q6).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| D15 | **`Button` defaults to `variant="secondary"` and `type="button"`** (was Q7).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| D16 | **A `Button` whose click handler returns a promise is loading until it settles** (was Q8).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| D17 | **Theming is CSS-variable tokens plus overridable recipes**, delivered through one CSS import (was Q9).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| D18 | **WebKit joins the test matrix** next to Chromium and Firefox (was Q10).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| D19 | **Six components are promoted to tier 1.0** (was Q11): `SkipLink`, `ScrollArea`, `ToggleButton`, `LoadingOverlay`, `Truncate`, `TagsInput`. Tables and layouts are built on them, and nothing should ship half ready for its dependents. Core 1.0 is now 55 components. This amends D10.                                                                                                                                                                                                                                                                                                                                                                   |
| D20 | **Table editing rows use floating labels by default, and the column header keeps its required marker as well** (was Q12). On a big table the headers are far from the row being edited, so each field names itself. `hidden` stays available for a compact row.                                                                                                                                                                                                                                                                                                                                                                                            |
| D21 | **A floating label sits inside the box**, which makes the box taller (was Q13). It suits the current styling.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| D22 | **A card is `Tile variant="inset"`**, not a component of its own (was Q14).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| D23 | **The tables renames are accepted, and deleting a row asks for confirmation by default** (was Q17). For more critical actions `ConfirmDialog` has an opt-in "type to confirm" (`confirmPhrase`), which a table can ask for per row.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| D24 | **`CopyButton` moves to tier 1.x; `StatusDot` becomes a `Badge` variant and `ProgressCircle` a `Progress` variant** (was Q18).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| D25 | **Danish labels ship as an optional import** next to the English defaults, after the 1.0 label keys have settled (was Q19).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| D26 | **The API is the authority on validation, and forms are built for that** (was Q15). Most projects will have a separate API that the browser calls directly; validating again on a SvelteKit server would be waste. A form is made with `createForm`: a submit function, an optional schema for instant checks in the browser, and a mapper from the API's error response to fields. **SvelteKit stays first-class**: `remoteForm`, in its own entry point, builds the same controller on SvelteKit remote forms, so a pure SvelteKit app loses nothing. A future cross-language validator framework plugs into the schema and the mapper and nothing else. |
| D27 | **Forms are not required to work without JavaScript.** Pages still render on the server; a form submits once the script has loaded. A SvelteKit remote form may happen to work without it, but nothing promises it.                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| D28 | **Tables know nothing about query** (was Q16). A table exposes neutral sort and page state. A new package, `@privaty/ui-query`, built on the query engine and core, holds the filter bar, search and the query state of a list, and supplies a table with its props. Many tables need no filters, and the two should not be tangled.                                                                                                                                                                                                                                                                                                                       |
| D29 | **The query engine is not UI and becomes its own project**, with a Go implementation expected next to the TypeScript one. Its spec stays in this repository until building starts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| D30 | **The specs are approved as a whole** (2026-12-02), after a quick read and not a line-by-line one. The build starts from them. Where building shows a spec to be wrong or unclear, the spec is corrected in the same change as the code, and the correction is noted in that spec's Decisions.                                                                                                                                                                                                                                                                                                                                                             |

## Open decisions

None. Q1–Q19 are all settled (D9–D29).

Every remaining open question has a leaning that gets built unless it is
changed; they are indexed in [open-questions.md](open-questions.md).

Names that are placeholders and open to change: the package name
`@privaty/ui-query`, and the names introduced for the forms and tables
APIs (`createForm`, `remoteForm`, the table's `processing` setting and its
`oncreate` / `onupdate` / `ondelete` handlers).

## Changes to what was approved

The checkpoint documents were approved on 2026-12-01. Writing the remaining
specs and the review changed them in these ways before the whole set was
approved (D30). None reverses a decision above; each is a correction or an
addition.

**Conventions**

- Label placement gained `end` and `floating`, with a table of how each kind
  of control resolves them (D11). Checkboxes and switches keep their label
  beside them whatever the form's default is.
- New shared names: `Key`, `HeadingLevel`, `HourCycle`, `TimeGranularity`;
  the props `headingLevel`, `side`, `multiple`, `selectionMode`; `value` as
  the identity of an item in a set.
- State: a fourth way to hold it, "pass and listen" (a plain `value` plus
  `onvaluechange`), which is what a forms layer needs; no bindable prop has
  a declared fallback; a typed control commits only when the value changed.
- `loading` means two different things, and each spec says which: the
  control is busy, or the data it shows is on its way.
- Every form control exports `focus()`.
- Styling hooks: `data-size` is present whenever the size is known;
  components may add documented `data-…` attributes of their own; a
  component that wraps one other component carries its own name.
- Accessibility baseline: every announcement goes through one announcer;
  reflow at 320 CSS px; focus never fully covered; a recorded exception for
  autofill on custom controls in 1.0.
- `Escape` closes a visible tooltip and also reaches the layer underneath.

**Core catalogue**

- An eleventh engine, the [announcer](core/engines/announcer.md), added by
  the accessibility review.
- `Card` is a `Tile` variant (D22).
- The compact breakpoint moved from config into the theme stylesheet, so
  page shells are right on a phone before any script runs.

**The three example specs**

- `Button`: resolves `variant` and `size` from a `ButtonGroup`; stays
  focusable when disabled inside a `Toolbar`; announces a loading state.
- `Popover`: its sheet chrome (handle, close button, backdrop) is the
  `Sheet`'s, not parts of its own; it is not hidden while it holds focus.
- `Select`: in the sheet presentation focus moves into the sheet; a footer
  is reachable with `Tab`; `Tab` in the searchable mode only chooses a row
  the user moved to; the searchable trigger is named so its value is read.

## The adversarial review

Six independent reviewers, none of which had seen the reasoning behind the
specs, each with one lens:

| Review                                                                      | Findings    | What it mostly found                                                                                              |
| --------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------- |
| Conventions conformance, core components a–l                                | 26          | Part lists out of step between Anatomy, `classes` and recipe; shared names reused without a reason                |
| Conventions conformance, core components m–z                                | 35          | The same, plus two specs written "by reference" that lacked their own key tables                                  |
| Cross-document consistency, core                                            | 38          | Engines and components disagreeing; the approved examples predating the shared recipes                            |
| Accessibility and keyboard, core                                            | 44          | Sheet presentation broke the keyboard model of choosers; no real mechanism behind "announced"; toasts over modals |
| Technical feasibility, core (tested in three browsers)                      | 24          | Seven statements of fact that were wrong about the platform, Svelte or Tailwind                                   |
| Forms, tables, layouts and query                                            | 49 + 5 nits | Contracts between the libraries that did not meet; dependencies on later-tier core components                     |
| Second pass: the rewritten forms, tables and query UI specs (after D26–D29) | 36 + 5 nits | Seams between the three packages; the forms backend boundary not carrying everything the controller needs         |

Every finding was checked against the text, then fixed, fixed differently,
or rejected with a reason. The whole set then passed three mechanical
checks: every relative link and anchor resolves, every component spec has
the fourteen sections in order, and no superseded name is left behind.

What the review did not cover:

- **The fixes were not themselves reviewed a second time**, except that
  the forms, tables and query UI specs were reviewed again after they were
  rewritten. The core fixes were applied by the same process that wrote
  the specs. A second pass over the amended core documents would be worth
  doing before the build starts.
- **Nothing was run.** The feasibility review tested platform claims in
  isolation; no component exists. Each spec's "to verify when building"
  list is real work, and the riskiest item is keeping toasts and
  announcements usable over a modal dialog
  ([layers](core/engines/layers.md#the-top-layer)), which needs a spike
  before the overlay phase.
- **No screen reader or real phone was used.** The accessibility review was
  a reading of the specs against the patterns and success criteria.
- **Visual design is not specified.** Token names and roles are; their
  values are decided when the theme file is built.

## Build progress

One row per increment, newest last. The per-component state (`Approved` →
`Built`) lives in each package's catalogue.

| Phase | Increment                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | State            |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 0     | Workspace: tooling, package skeletons, playground, test setup                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Built 2026-12-02 |
| 0     | `theme.css`: tokens, Tailwind registration, breakpoint, density scopes; `cn`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Built 2026-12-02 |
| 0     | Config, the recipe mechanism, `Icon`, `VisuallyHidden`, theme switching without the toggle, the shared types                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Built 2026-12-02 |
| 1     | The announcer engine; default props from config (`useDefaults`); the shared stage the browser tests render on                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Built 2026-12-02 |
| 1     | Actions: `Button`, `IconButton`, `Link`, `ToggleButton`, `ThemeToggle`, `SkipLink`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Built 2026-12-02 |
| 1     | Surfaces: `Canvas`, `Tile` with its inset variant, `TileHeader`, `Divider`, `ScrollArea`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Built 2026-12-02 |
| 1     | Status and feedback: `Badge`, `Tag`, `Kbd`, `EmptyState`, `Spinner`, `Skeleton`, `Progress`, `Alert`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Built 2026-12-02 |
| 2     | The field engine, as far as these need it; `Field`, `Fieldset`, `TextInput`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Built 2026-12-02 |
| 2     | The number half of the formatting engine; `Textarea`, `PasswordInput`, `SearchInput`, `NumberInput`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Built 2026-12-02 |
| 2     | `Checkbox`, `Switch`, `CheckboxGroup`, `RadioGroup`; the option part of the collection engine; the field engine finished                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Built 2026-12-02 |
| 3     | The positioning, layers, focus scope and presence engines; `Popover`, `Tooltip`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Built 2026-12-03 |
| 3     | The modal half of the layers engine; `Dialog`, `ConfirmDialog`, `Drawer`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Built 2026-12-03 |
| 3     | The presentation engine and swipe to dismiss; `Sheet`, the sheet presentation of `Popover`, `LoadingOverlay`, `Truncate`; the way out of `Alert` and the tooltip of an icon-only `ToggleButton`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Built 2026-12-03 |
| 3     | Modals beside an on-screen keyboard: what is seen of the page (`visibleFrame`), a dialog that scrolls as a whole, the page held still under a finger, a body that fades at an edge with more beyond it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Built 2026-12-03 |
| 4     | The rest of the collection engine as far as a single choice needs it (typeahead, filtering and marking, paging, the list's state, the shared chooser and its popup); `Select`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Built 2026-12-03 |
| 4     | `MultiSelect`, on the same chooser: several choices, the tags of the box on one line with a count of the rest                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Built 2026-12-03 |
| 4     | `Combobox`: a text field with the chooser's popup, its text settled when the field is left; the box of a control as part of its layer; scroll edges that observe new content a frame later                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Built 2026-12-03 |
| 4     | `TagsInput`: a list of typed values as tags in a box that grows; a control that is left by a press settles as the press ends; tags under a floating label stand clear of it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Built 2026-12-03 |
| 4     | `Menu` and its items: rows that take focus, found in the page; submenus beside their row, and in the menu's place in a sheet; a list that is scrolled keeps its place when its layer is placed again                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Built 2026-12-03 |
| 4     | `SegmentedControl`: a group of radios as segments in a bar, with an indicator that is measured and slides; a field whose root is as wide as its control; a bar that scrolls only when its segments do not fit                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Built 2026-12-03 |
| 4     | `Tabs` and `Tab`: one component for a tab and its panel, rendered in three passes so that a server writes the list and the selected panel in one render; a panel that is a tab stop while it holds none; the indicator and the scrolling of the segmented control, along either axis                                                                                                                                                                                                                                                                                                                                                                                                                                    | Built 2026-12-03 |
| 4     | `Collapsible`: a section whose height runs between nothing and what its content needs, and is held to a length only while it moves; the collection engine finished; no bindable prop of the library has a fallback any more                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Built 2026-12-03 |
| 5     | The calendar engine and the date half of the formatting engine (dates, times and ranges as text, the segments of a format, pasted text); `Calendar` in its four modes, with one state class for it and for every calendar in a popup                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Built 2026-12-04 |
| 5     | The segment engine: a value typed into spinbuttons that are editable elements, with an adapter for each kind of value; `DateInput`, `TimeInput`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Built 2026-12-04 |
| 5     | The picker shell: a field with a button and a popup that is a sheet on a compact viewport; `DatePicker`, `MonthPicker`, `WeekPicker`, each a setup around one calendar picker                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Built 2026-12-04 |
| 5     | `DateRangePicker`: two dates as one control that reports once, with presets; `TimePicker`: a list of times with the focus on its rows; the formatting engine finished                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Built 2026-12-04 |
| 6     | `Toast`: a `Toaster` region in the top layer over every modal, a `toast()` function with a store that is the browser's alone, lifetimes that pause, swipes toward the edge                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Built 2026-12-04 |
| 6     | `Pagination`: pages as buttons or as links, a form that follows the room of its own box by a measure, a page size that keeps the user's place. Core tier 1.0 is built with it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Built 2026-12-04 |
| 6     | The close of core tier 1.0: every spec of the tier compared with the code (props, parts, labels, default props, tokens, recipes), and every unticked checklist item gone through. One test holds every control that is a box to the control height, one every form control to the frame's markup, one the recipes to the tokens                                                                                                                                                                                                                                                                                                                                                                                         | Built 2026-12-05 |
| -     | Checks beside the tests, in `apps/checks`, and the workflows that run them: the gates and a content security policy on Linux, the on-screen keyboard in Safari in the iOS Simulator, VoiceOver and NVDA over the playground. The theme switch adds no style element any more, which a strict policy refused. Extended on 2026-12-05 to every modal on the phone and to thirty journeys under the screen readers, which found: a select's value read cut short by VoiceOver, a calendar's day read twice, a closing modal that left focus on the body, a segment read as a percentage, a tall dialog that could not be scrolled above the keyboard on iOS, and a tooltip that made NVDA say "clickable" of its neighbors | Built 2026-12-05 |
| -     | What the close of tier 1.0 had left open, settled: under a finger the box of a control takes a press a little above and below itself (F3); the row of an option is no label around its input, which NVDA with Firefox called clickable (CG2); the radios of a group are the browser's own group until the page has hydrated (RG2); the body of a modal is a tab stop while it overflows and holds none, so that the keys scroll it in Safari (L2); the recipe mechanism is an entry of its own, `@privaty/ui/recipes`, for the sibling packages and for a project's components                                                                                                                                          |
| F1    | `@privaty/ui-forms`, phase 1: the backend boundary, `createForm` with `mapProblemDetails`, `remoteForm` in its own entry, the controller with its wiring, the validation model, and the `form` key of the config. The SvelteKit backend is tested against a stand-in written from the framework's source, and was seen to hold on a real remote form of SvelteKit 3.4.0 in the three browsers; the check that is kept comes with the playground's page in phase 3. The default id of a `createForm` form is not the same on a server and in a browser ([submission](forms/submission.md#decisions)).                                                                                                                    |

What building settled, and where a spec was corrected for it, is in each
spec's Decisions, and for the theme file in
[tokens](core/foundations/tokens.md#verified-when-building). The working
rules for the repository are in `AGENTS.md` at its root.

A built component can still have unticked items in its acceptance
checklist. Each says why next to it: a few wait for a component of tier
1.x (`ButtonGroup`), and the rest need a screen reader, a
coarse pointer, a real finger outside Chromium, the contrast themes of
Windows, autofill, or a phone's keyboard and
safe areas, which the test browsers and the playground do not have. They
were gone through at the close of tier 1.0, and what a later phase had
made testable is ticked.

Some of that is within reach of `apps/checks`, which runs on GitHub's
machines against the built playground: Safari in the iOS Simulator, with
its on-screen keyboard and a real touch; VoiceOver with WebKit and NVDA
with Chromium and Firefox, whose speech comes back as text; and the
playground under a content security policy. An item is ticked there when a
check holds it. The phone goes through the five modals of `/keyboard`
with a finger: each with the keyboard up and without, a field at its start
and one at its end, and a drag on it. The screen readers are taken on
thirty journeys through twenty-nine pages, and what they say after each
key is written down; a journey is held to the words that matter where a
reader once said something wrong. What was heard stands beside the
checklist item it belongs to, ticked or not. A real iPhone, VoiceOver on a
phone, TalkBack and JAWS are still nobody's but a person's.

One engine is built in parts, the gestures engine: swipe to dismiss is
built, for `Sheet`, `Drawer` and the sheet presentation of the popups;
dragging a value comes with `Slider` and `SplitPane`, and the long press
with `ContextMenu`. The formatting engine was the other, and is built: its
numbers in phase 2, its dates, times and segments with the calendar engine
in phase 5. The collection engine is built: the components of phase 6
that stand on it (`Listbox`, `ContextMenu`, `Toolbar`, `Tree`) add what
only they need.

A sibling package reaches the recipe mechanism (`defineRecipe`,
`useRecipe`) through an entry point of its own, `@privaty/ui/recipes`, and
so can a project.

Not explained yet: about once in a hundred runs of the test suite,
Playwright's Firefox loses its page a second or two into the run ("The
firefox page crashed while running tests") and the rest of that browser's
files do not run. No assertion fails, and the next run passes. It has
happened three times in some 280 runs, each time just after the first four
test files had finished, and running the theme toggle's tests six times in
one run did not make it more frequent. Firefox's own log has not been
captured for one yet; a run with `DEBUG=pw:browser*` that fails is the next
step.

A second way to lose a Firefox page is known and is not the library's:
with Playwright 1.65.1 and its Firefox 159.0, a script that scopes a
locator to an element with `role="group"` that is named by
`aria-labelledby`, queries inside it by role and then reads the result
with `evaluate` or `evaluateAll`, crashes the page. It does so on a plain
HTML file with no library code. It was met in a check against the
playground, not in the test run, and whether it is the same fault as the
one above is not known. Query by `data-ui` there.

## How a component spec is laid out

Every component spec has the same sections in the same order, so two specs
can be compared side by side. A section that does not apply is kept and
marked "None".

Two files in `core/components/` are deliberately not component specs and do
not follow the template: `later.md` (outlines of the later-tier components)
and `card.md` (the record of deciding that a card is a `Tile` variant).

1. **Header** — status, tier, build phase, what it replaces in v0.
2. **Purpose** — what it is for, and what to use instead when it is the wrong
   choice.
3. **Anatomy** — the parts, their `data-ui` names and elements.
4. **API** — props, snippets, callbacks, exported methods, where rest props
   land. Only what differs from or adds to the shared contracts in
   [conventions.md](conventions.md) is spelled out; the contracts are
   referenced by name.
5. **Behavior** — states and interactions, including pointer, touch and
   small-screen behavior.
6. **Keyboard** — the full key table.
7. **Accessibility** — roles, names, announcements, focus.
8. **Forms** — submission, reset and validation (form controls only).
9. **Styling hooks** — variants, sizes, tokens, attributes, recipe keys.
10. **Configuration** — labels, icons and default props read from config.
11. **Usage sketches** — a few short examples of the API shape. Illustrative
    only; not implementation.
12. **Decisions** — choices made in this spec and why, including lessons
    carried over from v0.
13. **Acceptance checklist** — what must be true, and tested, before the
    component counts as built.
14. **Open questions** — anything that still needs a decision.
