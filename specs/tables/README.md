# `@privaty/ui-tables` — tables

Status: Approved

Data tables: columns declared in markup, sorting, paging, expandable rows
and inline row editing. It is built from core's components and the forms
package's controller and wiring, and adds nothing of its own that one of
those already has.

A table knows nothing about filters or queries (decided 2026-12-01; [D28](../README.md#decisions-so-far)). Many tables need
neither, so the filter bar, the search and
the query that travels to an API live in
[`@privaty/ui-query`](../query-ui/README.md), which supplies a table with
its order, page and total through ordinary props.

Everything here follows [the conventions](../conventions.md).

## Contents

- [Scope](#scope)
- [How the package is layered](#how-the-package-is-layered)
- [Catalogue](#catalogue)
- [Build phases](#build-phases)
- [Changes from v0](#changes-from-v0)
- [What it needs from the other packages](#what-it-needs-from-the-other-packages)
- [Testing](#testing)
- [Decisions](#decisions)
- [Open questions](#open-questions)

## Scope

**In this package:** the table itself (layout, sticky header, pinned
columns, column groups, summary row, expansion, row actions), its sort and
page state, and the orchestration of row editing.

**Left to the other packages:**

| Concern                                                                                            | Owner                                                                                                                                                                                                                                                                                                                           |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every control and surface inside a table: buttons, inputs, selects, popups, tooltips               | [Core](../core/README.md)                                                                                                                                                                                                                                                                                                       |
| The empty message, the loading veil, clipped text, scrollbars, pagination, the delete confirmation | Core's [`EmptyState`](../core/components/empty-state.md), [`LoadingOverlay`](../core/components/loading-overlay.md), [`Truncate`](../core/components/truncate.md), [`ScrollArea`](../core/components/scroll-area.md), [`Pagination`](../core/components/pagination.md), [`ConfirmDialog`](../core/components/confirm-dialog.md) |
| Announcing sort changes, result counts and loading                                                 | Core's [announcer](../core/engines/announcer.md)                                                                                                                                                                                                                                                                                |
| Density                                                                                            | Core's [density scope](../core/foundations/density.md)                                                                                                                                                                                                                                                                          |
| Form state, validation, submission, wiring a control to a field                                    | [Forms](../forms/README.md)                                                                                                                                                                                                                                                                                                     |
| Filtering, searching, a filter bar, a query value, putting it in the address bar                   | [`@privaty/ui-query`](../query-ui/README.md), on the [query engine](../query/README.md)                                                                                                                                                                                                                                         |
| Fetching rows, counting them, saving a row, sorting and paging on an API                           | The project                                                                                                                                                                                                                                                                                                                     |

**Not goals for v1:**

- Filtering inside the table. A table shows the rows it is given.
- Column resizing, reordering, hiding or pinning by the user. Columns are
  what the page declares (D5: nothing is rearranged by dragging).
- Virtualized rows or columns ([core non-goal](../core/README.md#scope)).
  Large data is paged.
- Spreadsheet behavior: cell selection, fill, copy and paste of ranges,
  arrow-key movement between cells.
- Row grouping, tree rows, pivoting, export.
- A card or list rendering of the same data. A table stays a table on
  every screen size ([`Table`](components/table.md#small-screens)).

**Public surface.** Three entry points in 1.0, and a fourth after it:

| Entry                          | Holds                                                                                                                                                                                                              |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@privaty/ui-tables`           | Every component, class and type, as named exports                                                                                                                                                                  |
| `@privaty/ui-tables/theme.css` | The package's class scanning ([core theming](../core/foundations/theming.md#delivery))                                                                                                                             |
| `@privaty/ui-tables/testing`   | Test helpers ([Testing](#testing))                                                                                                                                                                                 |
| `@privaty/ui-tables/locales/*` | This package's label sets for other languages, Danish first (`labels.table`). Optional imports, after 1.0, as core's are (D25). Core's set does not hold another package's strings, so each package ships its own. |

What the main entry exports:

| Kind       | Names                                                                                                                                                                                                                                                                                                                                                            |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Components | `Table`, `Column`                                                                                                                                                                                                                                                                                                                                                |
| Class      | `TableController`                                                                                                                                                                                                                                                                                                                                                |
| Types      | `TableRows`, `TableRowsSource`, `TableRowOf`, `TableProcessing`, `TableSortTerm`, `TableSortDirection`, `TablePageChangeReason`, `TableSelectionMode`, `TableEditing`, `TableEditingChangeReason`, `TableEditorValues`, `TableDeleteConfirmation`, `TableEditorLayout`, `ColumnEditorArgs`, `ColumnWiring`, `ColumnEditorGroup`, and each component's props type |

**Dependencies.** Peer dependencies: `@privaty/ui`, `@privaty/ui-forms`
and `svelte`. Nothing else.

- It does not depend on `@privaty/query` or on `@privaty/ui-query`. The
  query UI package drives a table through plain props. It states the shape
  of those props itself and imports nothing from this package at run time;
  a type test on its side, with this package as a development dependency,
  checks that its object stays assignable to `Table`'s props
  ([query UI](../query-ui/README.md#scope)).
- It imports only the main entry of the forms package, never
  `@privaty/ui-forms/sveltekit`. A SvelteKit app hands a table a form made
  there ([`remoteForm`](../forms/sveltekit.md)) through
  [`editorForm`](editing.md).
- It imports nothing from a framework and nothing from a schema library.
  v0's main entry imported SvelteKit's remote-form types and valibot.

## How the package is layered

Each layer uses only the layers above it, and the packages named.

1. **Recipes, labels, icons** — this package's entries in the shared
   [config](../core/foundations/config.md#other-packages), added by
   declaration merging: `recipes.table`, `labels.table`, `defaults.Table`,
   `defaults.Column`, and five icon names: `sortAscending`,
   `sortDescending`, `edit`, `delete` and `reset`.
2. **Data model** — rows, row keys, the order and the page as state, who
   sorts and pages, loading and empty states. [data.md](data.md)
3. **Controller** — a table's state as one object, for state that must
   outlive the component or be reached from elsewhere.
   [controller.md](controller.md)
4. **Row editing** — editor sessions on top of the forms package.
   [editing.md](editing.md)
5. **Components** — `Table`, `Column`.

## Catalogue

- **Tier** — `1.0`: required for the 1.0 release. `1.x`: follows soon
  after. `Later`: outlined, built when a project needs it.
- **Phase** — build order within this package, see
  [Build phases](#build-phases).
- **Spec** — `—` not started, then `Draft`, `In review`, `Approved`,
  `Built`.

### Machinery

| Name              | What it is                                                                                                                                | In v0                                                                                                    | Tier | Phase | Spec                      |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---- | ----- | ------------------------- |
| Data model        | Rows, a rows source, row keys, `sort`, `page` and `pageSize` as bindable state, internal or external processing, loading and empty states | `rows`, `RowsSource`, `rowKey`, the veil, the empty row; sort state inside the table or in a query value | 1.0  | 1–2   | [Built](data.md)          |
| `TableController` | A table's state and imperative actions as one object                                                                                      | Exists; held only the editor state and a scroll request                                                  | 1.0  | 2     | [Built](controller.md)    |
| Row editing       | Create, edit and delete rows inline, one editor session at a time, saved by plain functions or by a form the page supplies                | Exists, on SvelteKit remote forms directly                                                               | 1.0  | 3–4   | [Built](editing.md)       |
| Config: `table`   | Labels, recipes, icons, default props                                                                                                     | Labels in core's config; `tableTheme`                                                                    | 1.0  | 0     | Built, per component spec |
| `fakeRowsSource`  | A rows source a test can drive                                                                                                            | Fake remote forms                                                                                        | 1.0  | 1     | [Built](#testing)         |

### Components

| Name     | What it is                                                                | In v0  | Tier | Phase | Spec                          |
| -------- | ------------------------------------------------------------------------- | ------ | ---- | ----- | ----------------------------- |
| `Table`  | The table: header, rows, summary, expansion, actions, editors, pagination | Exists | 1.0  | 1–4   | [Built](components/table.md)  |
| `Column` | Declares one column inside a `Table`                                      | Exists | 1.0  | 1     | [Built](components/column.md) |

`FilterBar`, which v0 shipped in this package, is now
[`@privaty/ui-query`'s](../query-ui/components/filter-bar.md).

### Capabilities by tier

Features of `Table` that are not all 1.0. Each is specified in the spec
named, with its tier marked there.

| Capability                                                    | In v0                           | Tier  | Spec                                                             |
| ------------------------------------------------------------- | ------------------------------- | ----- | ---------------------------------------------------------------- |
| Columns, groups, widths, developer-declared pins, summary row | Exists                          | 1.0   | [`Column`](components/column.md), [`Table`](components/table.md) |
| Sorting by one column, by the table or elsewhere              | Exists                          | 1.0   | [data](data.md#sorting)                                          |
| Expandable rows                                               | Exists                          | 1.0   | [`Table`](components/table.md#expandable-rows)                   |
| Row actions, delete with confirmation                         | Exists; the confirmation is new | 1.0   | [editing](editing.md#deleting)                                   |
| Create and edit rows inline                                   | Exists                          | 1.0   | [editing](editing.md)                                            |
| Pagination                                                    | New                             | 1.0   | [data](data.md#paging)                                           |
| Row selection                                                 | New                             | 1.x   | [`Table`](components/table.md#row-selection)                     |
| Editing in a sheet on compact viewports                       | New                             | 1.x   | [editing](editing.md#later-editing-in-a-sheet)                   |
| Sorting by several columns                                    | New                             | 1.x   | [data](data.md#sorting)                                          |
| Column visibility chosen by the user (a columns menu)         | New                             | Later | —                                                                |
| Keyboard navigation between cells (the grid pattern)          | New                             | Later | [`Table`](components/table.md#accessibility)                     |

## Build phases

Built after core 1.0 and forms 1.0. Each phase needs only what earlier
phases, and the packages named, provide.

| Phase | Builds                      | Contents                                                                                                                                | Needs                                                                    |
| ----- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 0     | Foundations                 | `theme.css`, recipes, labels, icons, config types                                                                                       | Core phase 0                                                             |
| 1     | The display table           | `Table` and `Column` for showing rows: header, groups, widths, pins, summary, clipping, density, empty and loading states, rows sources | Core `EmptyState`, `Tooltip`, `LoadingOverlay`, `Truncate`, `ScrollArea` |
| 2     | Sorting, paging, controller | `sort`, `page` and `pageSize`, internal and external processing, pagination, `TableController`                                          | Core `Pagination` and the announcer                                      |
| 3     | Expansion and actions       | Expandable rows, the actions column, delete with confirmation                                                                           | Core `IconButton`, `ConfirmDialog`                                       |
| 4     | Editing                     | Editor sessions, create and edit rows                                                                                                   | Forms 1.0                                                                |
| 5     | The rest                    | Tier 1.x capabilities, then later ones on demand                                                                                        |                                                                          |

Phase 0 is built (2026-12-06): the package's stylesheet, the recipe of the
table, its labels and icons, and the types that put all four into core's
config.

Phase 1 is built (2026-12-06): `Table` and `Column` for showing rows, and
the entry `@privaty/ui-tables/testing` with `fakeRowsSource`. The
playground has the page `/table`. The simulator check takes a finger over
its rows and its columns, and two journeys take the screen readers
through it.

Phase 2 is built (2026-12-07): sorting and paging by the table and
elsewhere (`processing`), the pagination bar with the row summary, and
`TableController` with the order, the page and `scrollToColumn`. The
playground's `/table` has three tiles for them, the simulator check
presses a sortable header, and a journey takes the readers over one.

Phase 3 is built (2026-12-07): rows that open a detail (`detail`,
`expanded`), the actions column with the `actions` snippet, and delete
with its question (`ondelete`, `confirmDelete`). The playground's `/table`
has three tiles for them, the simulator check opens a detail and deletes a
row with a finger, and two journeys take the readers over a toggle and a
delete.

Phase 4 is built (2026-12-07): creating and editing rows in place. One
editor is open at a time, saved by the page's functions (`oncreate`,
`onupdate`, with `editorSchema` for rules in the browser) or by a form the
page supplies (`editorForm`); `editing` is bound, plain or the
controller's, which has `startCreate`, `startEdit`, `closeEditor` and the
editor's `form`. The playground's `/table` has three tiles for it, one of
them on SvelteKit's own remote form, the simulator check opens, saves and
cancels an editor with a finger, and two journeys take the readers through
an edit and an add. With it tier 1.0 of the package is built. What is left
open in the checklists, each with its reason: an editor that awaits, which
is not part of 1.0; driving a table from a query state, which comes with
`@privaty/ui-query`; and row selection, which is tier 1.x.

## Changes from v0

### Renames

Accepted 2026-12-01.

| v0                                                                                                                                     | v1                                                                     | Why                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `key` (`Column`)                                                                                                                       | `field`                                                                | It names the row's field and the form's field ([`Column`](components/column.md#decisions)).   |
| `value` (`Column`: the accessor)                                                                                                       | `accessor`, optional                                                   | `value` on an item is its identity in the shared vocabulary. Defaults to `row[field]`.        |
| `field` (argument of the `editor` snippet)                                                                                             | `wire`                                                                 | One object to spread onto the control ([editing](editing.md#api)).                            |
| `expanded` (the snippet)                                                                                                               | `detail`                                                               | `expanded` is the shared name for the bindable list of open items.                            |
| `createSeed` (`Column`)                                                                                                                | `createValue`                                                          | It is a value; "seed" was internal vocabulary.                                                |
| `pin="left"` / `"right"`                                                                                                               | `pin="start"` / `"end"`                                                | The shared `Alignment` words.                                                                 |
| `tableClass`, `headerCellClass`, `cellClass`, `rowClass`, `editorRowClass`, `summaryCellClass`, `groupHeaderCellClass`, `loadingClass` | `classes={{ … }}`                                                      | One prop, keyed by part.                                                                      |
| `tableTheme`                                                                                                                           | `recipes.table`                                                        | Recipes are config, overridable per project ([core recipes](../core/foundations/recipes.md)). |
| `controller.close()`                                                                                                                   | `controller.closeEditor()`                                             | The controller now holds more than the editor.                                                |
| `TableEditor` (`{ type: "idle" }`, …)                                                                                                  | `TableEditing` (`null`, `{ mode: "create" }`, `{ mode: "edit", key }`) | Idle is the empty value, `null`.                                                              |
| `RowKey`                                                                                                                               | Core's `Key`                                                           | The same type already exists.                                                                 |

### Moved to `@privaty/ui-query`

| v0, and the first v1 draft of this package                     | Now                                                                                                                        |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `FilterBar`, `FilterPreset`                                    | [`FilterBar`](../query-ui/components/filter-bar.md) and `QueryPreset` in the query UI package                              |
| `query` and `queryValue` on `Table`                            | The [query state](../query-ui/state.md), which hands the table `sort`, `page`, `pageSize`, `total` and `filtered` as props |
| Server sorting by a query definition                           | `processing="external"` on the table; the query state sends the order to the API                                           |
| Client filtering and sorting through a query definition        | The query state applies the query to the rows and passes the result                                                        |
| `presetState`, and the functions that replaced it in the draft | The query state's presets                                                                                                  |

### Removed

| v0                                                                                | Instead                                                                                                                                                                                              |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createForm`, `editForm` as remote forms, `createSchema`, `editSchema`            | `oncreate` and `onupdate`, plain async functions, with an optional `editorSchema`; or `editorForm`, which returns a [`FormController`](../forms/controller.md) the page made ([editing](editing.md)) |
| `onsuccess`, `onerror`                                                            | Nothing: what follows a save is written in the page's own handler                                                                                                                                    |
| `idKey`, `hiddenFields`                                                           | Nothing: a handler receives the row and its key; a form the page makes carries its own extra values                                                                                                  |
| `EditorField`, `HiddenField`, `HiddenFieldAttributes`, `ColumnRegistration` types | The forms [wiring](../forms/wiring.md); registration is internal                                                                                                                                     |
| `tooltip` (`Column`), `title` tooltips on every cell                              | `format` on `Column` for the text; core `Truncate`, which shows the full text only when it is clipped                                                                                                |
| The table's own scrollbar styling                                                 | Core `ScrollArea`                                                                                                                                                                                    |
| The table's own loading veil and empty text                                       | Core `LoadingOverlay` and `EmptyState`                                                                                                                                                               |
| The table's density context                                                       | Core's `data-ui-density` attribute                                                                                                                                                                   |
| The table's own live region for sort and row-count messages                       | Core's [announcer](../core/engines/announcer.md)                                                                                                                                                     |
| Wrapping the whole table in a `<form>` while editing                              | A form element in the editor row's actions cell ([editing](editing.md#the-form-element))                                                                                                             |
| "One editor per tree of nested tables"                                            | Nothing: nested tables edit independently, since forms no longer nest                                                                                                                                |
| The dependencies on SvelteKit, valibot and the query package                      | None of the three                                                                                                                                                                                    |

### Added

Pagination; `sort`, `page` and `pageSize` as bindable state; one switch
for who sorts and pages; a `total` and a `filtered` prop; the delete
confirmation, with an optional phrase to type for critical deletes;
floating labels in editor rows; a `required` column with a marker in its
header; `format`, `align` and `rowHeader` on a column; a bindable
`expanded` and `editing`; a second empty title for filtered rows;
announcements for sorting and result counts; focus management around
editors; reactive columns (v0 captured a column's props once).

## What it needs from the other packages

Requests, not workarounds. The last column says where each stands.

| #   | From  | Need                                                                                                                                                                                                            | Why                                                                                                                            | Stands                                                                                           |
| --- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| T1  | Forms | **`createForm({ initialValues, submit, schema? })` in the main entry**, returning a `FormController`, with a default error mapping when none is passed.                                                         | The simple path: the table makes each session's controller from the page's handler.                                            | Provided ([submission](../forms/submission.md)); the default mapper is config's `form.mapError`. |
| T2  | Forms | **Controls associated with a form from outside its element**: saving, validation, reset, `Enter`, focus after a failed save and mounted-field tracking work for them, for a controller from either forms entry. | A `<form>` cannot wrap table rows.                                                                                             | Provided ([wiring](../forms/wiring.md#controls-outside-the-forms-element)).                      |
| T3  | Forms | **`form.reset(values)` with a partial set** keeps the initial values of fields not named, and works before a `Form` is mounted.                                                                                 | With `editorForm`, the table seeds the editable columns' fields; the page may have given others.                               | Provided ([controller](../forms/controller.md#actions)).                                         |
| T4  | Forms | **Field paths with index segments** (`months.0.value`) in the wiring methods.                                                                                                                                   | Grouped columns save one array field ([`Column`](components/column.md#grouped-editors)).                                       | Provided ([wiring](../forms/wiring.md#methods)).                                                 |
| T5  | Forms | **`SubmitButton`, `ResetButton` and `FormError` accept `form={null}`** without a warning.                                                                                                                       | A toolbar button bound to [`controller.form`](controller.md#editor-actions) has no form while no editor is open.               | Provided ([`SubmitButton`](../forms/components/submit-button.md#outside-the-forms-element)).     |
| T6  | Core  | **`LoadingOverlay`, `Truncate` and `ScrollArea` in core 1.0.**                                                                                                                                                  | The display table (phase 1) is built on them.                                                                                  | Provided: all three are tier 1.0 in core (D19).                                                  |
| T7  | Core  | **`Pagination` with an unknown total**: previous and next only, when neither `total` nor `pageCount` is known.                                                                                                  | An API that does not count rows.                                                                                               | Open question [TA8](data.md#open-questions); not needed while a total stays required.            |
| T8  | Core  | **Reading the ambient field context** (`getFieldContext`), next to `setFieldContext`.                                                                                                                           | The column header shows the required marker according to the marker policy set around the table.                               | Provided ([field engine](../core/engines/field.md#fieldset)).                                    |
| T9  | Core  | **The compact breakpoint as container-query variants** (`@max-ui-compact:`, `@ui-compact:`).                                                                                                                    | Pins are released by the width of the table's container, decided in CSS at first paint.                                        | Provided ([core tokens](../core/foundations/tokens.md#breakpoint)).                              |
| T10 | Forms | **`HiddenInput` that works with a controller from either forms entry**, and outside the form element's markup order (it is rendered in the actions cell).                                                       | The table renders one per key of a grouped editor, so a remote form submits the keys ([editing](editing.md#the-form-element)). | Provided ([`HiddenInput`](../forms/components/hidden-input.md)).                                 |
| T11 | Forms | **A defined outcome for a submission that outlives its form.**                                                                                                                                                  | The table keeps a saving session mounted and cites the rule for why.                                                           | Provided ([validation](../forms/validation.md#a-submission-that-outlives-its-form)).             |

## Testing

`@privaty/ui-tables/testing` ships:

| Export           | What it is                                                                            |
| ---------------- | ------------------------------------------------------------------------------------- |
| `fakeRowsSource` | A [rows source](data.md#rows) a test controls: set its rows, start and finish a load. |

- Row editors need no fake: `oncreate`, `onupdate` and `ondelete` are
  plain functions, so a test passes ones it controls and resolves or
  rejects them. A test of the `editorForm` path returns the controller of
  a `fakeForm` from the forms package's
  [testing entry](../forms/testing.md). v0's fake
  remote forms (`fakeEditableRemoteForm`, `fakeKeyedRemoteForm`) are gone
  with the remote-form coupling.
- Tests find parts by role and name first, and by the `data-ui` hooks
  where a part has no role.

## Decisions

- **A table knows nothing about query** (decided 2026-12-01; D28). Many tables
  need no filter, and tying the two together tangled them. The table has
  neutral state; the query UI package supplies it. The filter bar, presets
  and URL handling left with it
  ([data model](data.md#decisions)).
- **Built from core and forms, nothing duplicated.** v0 tables carried
  their own veil, empty state, truncation, scrollbars, density provider,
  live region and remote-form handling. Each of those now has one owner.
- **`Table` with `Column` children stays** (D2): the consumer authors the
  structure, and columns hold snippets, which an array of column objects
  cannot hold comfortably.
- **A table is a table, not a grid.** Interactive content inside cells is
  reached with `Tab`, as on any page. Arrow-key cell navigation is a
  different widget with different expectations, and is not in v1's first
  tiers ([`Table`](components/table.md#accessibility)).
- **Saving is plain functions; a form from the page is the alternative**
  (decided 2026-12-01; D26). The browser calls the API directly
  and the API is the master of validation, so a table needs only "how to
  save". A SvelteKit app can still hand each session a remote form through
  `editorForm`; the table does not care which made the controller and
  never imports the SvelteKit entry ([editing](editing.md#decisions)).
- **The form element does not wrap the table.** This removes three v0
  workarounds at once: remounting the table on every editor switch, saving
  and restoring scroll position around it, and forbidding editors in
  nested tables ([editing](editing.md#the-form-element)).
- **State is bindable; the controller is optional.** v0's controller was
  the only way to open an editor from outside. In v1 that is the bindable
  `editing`, and the controller is a convenience for holding all of a
  table's state in one object ([controller](controller.md)).
- **Horizontal scrolling on small screens, not cards.** The same markup
  and the same mental model everywhere; pinned columns give way when there
  is no room ([`Table`](components/table.md#small-screens)).
- **Editor controls have floating labels by default, and the column
  header keeps its required marker as well** (decided 2026-12-01; D20). On a big table the headers are far from a row
  being edited near the bottom, so each editor shows its own name and
  marker; the header marker stays for reading the table. The editing row
  is taller than a display row for it, which is accepted.
  `editorLabelPlacement="hidden"` gives the compact row
  ([editing](editing.md#labels-and-required-columns)).
- **Deleting asks for confirmation by default** (decided 2026-12-01; D23),
  through core's `ConfirmDialog`. A table can also require a typed
  phrase for critical deletes; that is opt-in
  ([editing](editing.md#deleting)).
- **The renames from v0 are accepted** (decided 2026-12-01; D23): `field`,
  `accessor`, `detail` and the rest of the [renames table](#renames).

- **Found while building phase 0** (2026-12-06):
  - **An icon of this package is optional in core's `UiIcons`**, as its
    group of labels is in `UiLabels`: core's defaults hold nothing of this
    package's. A table reads its own where the config names none
    (`tableIcons`, `tableLabels`), so a project that sets one label keeps
    the others. The package's own icons come from the icon set core uses,
    which is a dependency of this package for that.
  - **The stylesheet declares no token.** A table reads `--ui-table-*` with
    a token of core as the fallback, as every component token is read. The
    three that give a cell its room fall back on tokens a density scope
    sets (`--ui-control-height`, `--ui-control-padding`, `--ui-field-gap`).
  - **`TableLabels` and `TableIcons` are exported**, for a project that
    writes a label set of its own.
  - **Default props so far**: `defaults.Table` takes `density`, and
    `defaults.Column` `align`. Each phase adds what it builds.

## Open questions

Each has a leaning, which is what gets built unless it is changed. Further
questions are in the individual documents.

| #   | Question                                                | Leaning                                                                                                 |
| --- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| TA2 | Is row selection 1.0 or 1.x? v0 has none.               | 1.x. It is fully specified so the API is reserved.                                                      |
| TA3 | Is editing in a sheet on compact viewports 1.0 or 1.x?  | 1.x. Inline editing works on a phone in 1.0; the sheet is the better experience and should follow soon. |
| TA4 | Should pagination be 1.0, although v0 tables have none? | Yes. Core's `Pagination` is 1.0 for this purpose, and an API-backed list needs it from the start.       |

The questions in other documents that change the most:

- TA18, in [row editing](editing.md#open-questions): the loose typing of
  the values a save handler receives.
- TA20, in [`Table`](components/table.md#open-questions): which columns
  stay pinned in a narrow container.
