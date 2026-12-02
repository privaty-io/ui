# `@privaty/ui-query` — query UI

Status: Approved

The user interface for filtering, searching, sorting and paging a list:
one state object per list view, a filter bar, and the pieces that connect
them to a table, a pagination control, a search field and the address bar.

It is built on two things and adds nothing either already has:

| On                                                 | For                                                                     |
| -------------------------------------------------- | ----------------------------------------------------------------------- |
| [`@privaty/query`](../query/README.md), the engine | The query value, its validation, its text form, applying it to an array |
| [`@privaty/ui`](../core/README.md), core           | Every control and surface: tags, popovers, selects, inputs, buttons     |

The split was decided 2026-12-01
([D28 and D29](../README.md#decisions-so-far)): the query engine is not
user interface and becomes a project of its own; a table should not know
about queries, since many tables need no filter; this package sits between
them and supplies a table with what it needs.

Everything here follows [the conventions](../conventions.md).

## Contents

- [Scope](#scope)
- [How the package is layered](#how-the-package-is-layered)
- [Catalogue](#catalogue)
- [Build phases](#build-phases)
- [Using it with a table](#using-it-with-a-table)
- [The API side](#the-api-side)
- [Where the pieces came from](#where-the-pieces-came-from)
- [Decisions](#decisions)
- [Open questions](#open-questions)

## Scope

**In this package:** the query state of a list view (the current filter,
order and page against a query definition), the filter bar, presets, the
quick search, the bindings that hand that state to a table, a pagination
control and a search field, and keeping the state in the address bar.

**Left to others:**

| Concern                                                                        | Owner                                                                                    |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| What a query is: fields, operators, the wire format, validation, the text form | The engine, [`@privaty/query`](../query/README.md)                                       |
| Executing a query: turning it into SQL, or filtering an array                  | The engine's converters; on a Go API, the engine's Go implementation                     |
| Every control the filter bar is made of                                        | [Core](../core/README.md)                                                                |
| Showing rows, sortable headers, the pagination bar under a table               | [`@privaty/ui-tables`](../tables/README.md)                                              |
| Fetching rows and counting them                                                | The project                                                                              |
| Reading and changing the address bar                                           | The project's router, through a two-function binding ([state](state.md#the-address-bar)) |

**Not goals for v1:**

- A builder for nested `or` and `not` groups. Such parts of a filter are
  shown and can be removed, not edited
  ([`FilterBar`](components/filter-bar.md#chips)).
- Saved views, shared filters, per-user defaults. The state's value and
  text form are what such a feature would store; storing is the project's.
- Fetching. The state never calls an API. It says what to ask for.

**Public surface.** Three entry points in 1.0, and a fourth after it:

| Entry                         | Holds                                                                                                                                                                                                                                           |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@privaty/ui-query`           | Every component, function and type, as named exports                                                                                                                                                                                            |
| `@privaty/ui-query/theme.css` | The package's class scanning ([core theming](../core/foundations/theming.md#delivery))                                                                                                                                                          |
| `@privaty/ui-query/sveltekit` | The address-bar binding for SvelteKit ([state](state.md#the-sveltekit-binding))                                                                                                                                                                 |
| `@privaty/ui-query/locales/*` | This package's label sets for other languages, Danish first: the filter bar's labels and operator wording. Optional imports, after 1.0, as core's are (D25). Core's set does not hold another package's strings, so each package ships its own. |

What the main entry exports:

| Kind      | Names                                                                                                                                                                                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component | `FilterBar`                                                                                                                                                                                                                                                               |
| Functions | `createQueryState`, `resolveQueryValue`                                                                                                                                                                                                                                   |
| Types     | `QueryState`, `QueryStateOptions`, `QueryStateEntry`, `QueryChangeReason`, `QueryPreset`, `QueryTogglePreset`, `QuerySelectPreset`, `QueryUrlBinding`, `QueryTableProps`, `QueryPaginationProps`, `QuerySearchProps`, `QueryResult`, `QueryResultFacts`, `FilterBarProps` |

**Dependencies.** Peer dependencies: `@privaty/ui`, `@privaty/query` and
`svelte`. The SvelteKit entry also needs `@sveltejs/kit`.

- **It does not import `@privaty/ui-tables`, and tables does not import
  it.** The table binding is an object of plain props whose shape this
  package states itself ([`QueryTableProps`](state.md#driving-a-table)). A
  type test, with tables as a development dependency, checks that the
  object is assignable to `Table`'s props, so the two cannot drift
  unnoticed.
- The main entry imports nothing from a framework and nothing from a
  schema library; the engine is the only one that knows the schema
  library.

## How the package is layered

Each layer uses only the layers above it, and the packages named.

1. **Recipes, labels, icons** — this package's entries in the shared
   [config](../core/foundations/config.md#other-packages), added by
   declaration merging: `recipes.filterBar`, `labels.filterBar`,
   `defaults.FilterBar`, and one icon name, `filter`.
2. **Query state** — the value, its parts, the filter as a list of
   entries, presets, the search, applying a query to rows.
   [state.md](state.md)
3. **Bindings** — what the state hands to a table, a pagination control
   and a search field, and the address-bar binding.
   [state.md](state.md#what-the-state-hands-out)
4. **Components** — `FilterBar`.

## Catalogue

- **Tier** — `1.0`: required for the 1.0 release. `1.x`: follows soon
  after. `Later`: outlined, built when a project needs it.
- **Phase** — build order within this package, see
  [Build phases](#build-phases).
- **Spec** — `—` not started, then `Draft`, `In review`, `Approved`,
  `Built`.

### Machinery

| Name                             | What it is                                                                                      | In v0                                                                   | Tier | Phase | Spec                                                   |
| -------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ---- | ----- | ------------------------------------------------------ |
| `createQueryState`, `QueryState` | The state of one list view: filter, order, page, presets, search, against a definition          | New. v0 kept a query value in the page and private state in `FilterBar` | 1.0  | 1     | [Approved](state.md)                                   |
| `resolveQueryValue`              | The value a view starts with, for given options and URL text. Pure; for load functions          | New                                                                     | 1.0  | 1     | [Approved](state.md#starting-value)                    |
| Table binding                    | `state.table()`: the props that drive a table                                                   | `query` and `queryValue` on `Table`                                     | 1.0  | 2     | [Approved](state.md#driving-a-table)                   |
| Pagination binding               | `state.pagination()`: the props for core's `Pagination`, for a list that is not a table         | New                                                                     | 1.0  | 2     | [Approved](state.md#driving-a-pagination-control)      |
| Search binding                   | `state.search()`: the props for core's `SearchInput`, for a search field outside the filter bar | New. v0's search was part of `FilterBar` only                           | 1.0  | 2     | [Approved](state.md#driving-a-search-field)            |
| `state.apply`                    | Filters, sorts and pages rows held in the browser, with the engine's array converter            | Client sorting inside `Table`                                           | 1.0  | 2     | [Approved](state.md#applying-the-query-in-the-browser) |
| `QueryUrlBinding`                | Two functions that connect the state to the address bar                                         | New                                                                     | 1.0  | 3     | [Approved](state.md#the-address-bar)                   |
| `queryParam`                     | That binding for SvelteKit, in `@privaty/ui-query/sveltekit`                                    | New                                                                     | 1.0  | 3     | [Approved](state.md#the-sveltekit-binding)             |
| Config: `filterBar`              | Labels, recipe, icon, default props                                                             | Labels in core's config; part of `tableTheme`                           | 1.0  | 0     | Approved, in the component spec                        |

### Components

| Name        | What it is                                                          | In v0                           | Tier | Phase | Spec                                 |
| ----------- | ------------------------------------------------------------------- | ------------------------------- | ---- | ----- | ------------------------------------ |
| `FilterBar` | Conditions as chips, a quick search and presets, over a query state | Exists, in `@privaty/ui-tables` | 1.0  | 4     | [Approved](components/filter-bar.md) |

No other component is needed in 1.0. A search field on its own is core's
`SearchInput` with `state.search()` spread onto it, and a pagination
control on its own is core's `Pagination` with `state.pagination()`; a
component for either would only wrap one tag.

### Later

| Capability                                                        | Tier  | Notes                                                              |
| ----------------------------------------------------------------- | ----- | ------------------------------------------------------------------ |
| The filter bar collapsing into one button and a sheet when narrow | 1.x   | [QU8](components/filter-bar.md#open-questions)                     |
| An editor for `or` and `not` groups                               | Later | Together with the engine's structured view of such filters         |
| Saved views                                                       | Later | Storage is the project's; this would be a picker over stored texts |

## Build phases

Built after core 1.0 and the engine's TypeScript implementation. It does
not wait for tables: nothing here imports that package.

| Phase | Builds      | Contents                                                                                        | Needs                                                                                                                                                                 |
| ----- | ----------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0     | Foundations | `theme.css`, recipe, labels, icon, config types                                                 | Core phase 0                                                                                                                                                          |
| 1     | Query state | `createQueryState`, the value and its parts, entries, presets, search text, `resolveQueryValue` | The engine: metadata, conditions, validation, helpers, serialization                                                                                                  |
| 2     | Bindings    | `table()`, `pagination()`, `search()`, `apply()`                                                | The engine's array converter; core `Pagination`, `SearchInput`; tables as a development dependency for the type test                                                  |
| 3     | Address bar | `QueryUrlBinding`, `queryParam`                                                                 | SvelteKit, for the helper only                                                                                                                                        |
| 4     | Filter bar  | `FilterBar`                                                                                     | Core `Popover`, `Select`, `MultiSelect`, `SearchInput`, `Tag`, `Badge`, `Button`, `ToggleButton`, `TagsInput`, `SegmentedControl`, the text, number and date controls |
| 5     | The rest    | Tier 1.x and later items on demand                                                              |                                                                                                                                                                       |

## Using it with a table

The state hands a table its props as one object. The table does not know
where they come from, and neither package imports the other's components.

**Rows from an API.** The state says what to ask for; the page asks.

```svelte
<script lang="ts">
  import { createQueryState } from "@privaty/ui-query";
  import { queryParam } from "@privaty/ui-query/sveltekit";
  import { productList } from "./product-list"; // the options, shared with the load function

  let { data } = $props(); // { rows, total }, loaded for the query in the URL

  const list = createQueryState({ ...productList, url: queryParam("q") });
</script>

<FilterBar queryState={list} fieldLabels={{ name: "Name", price: "Price" }} />

<Table
  rows={data.rows}
  {...list.table({ total: data.total, loading: navigating.to !== null })}
  aria-label="Products"
>
  <Column field="name" label="Name" sortable />
  <Column field="price" label="Price" align="end" sortable />
</Table>
```

The load function computes the same value from the same URL with
[`resolveQueryValue`](state.md#starting-value) and sends it to the API
([the API side](#the-api-side)). A press on a header or a page writes the
state, the state writes the URL, the load runs again, and the table shows
the new rows.

**Rows in the browser.** For a list small enough to hold in full, the
state applies the query itself.

```svelte
<script lang="ts">
  const list = createQueryState({ definition: productQuery, searchFields: ["name", "sku"] });
  const result = $derived(list.apply(allProducts));
</script>

<FilterBar queryState={list} />

<Table rows={result.rows} {...list.table({ total: result.total })} aria-label="Products">…</Table>
```

The table is told that sorting and paging happen elsewhere in both cases
(`processing="external"` is part of the spread): in the first by the API,
in the second by `list.apply`.

What the spread contains, and how each prop maps to the query value, is in
[state](state.md#driving-a-table).

## The API side

The usual backend of a project that uses this package is not written in
TypeScript. The projects it is built for have a Go API whose OpenAPI
document generates the TypeScript client, and the browser calls that API
directly.

- **What travels** is the query value in the engine's
  [wire format](../query/wire-format.md): plain JSON. The page sends
  `list.value` as a request body, or `list.text` (the canonical text form)
  as a URL parameter of the API call. Both are the same value.
- **The API validates and executes it.** What this package validated in
  the browser is a convenience for the user; the API is the master and
  checks the query again against its own definition, as it does for every
  input.
- **A Go API needs a Go implementation of the wire format**: a validator
  and something that turns a valid query into SQL. That belongs to the
  engine project, whose wire-format document is written to be implemented
  from its text alone. It is not specified here.
- **The definition a front end needs** can be written in TypeScript next
  to the page, or received from the API as data: the engine's
  `QueryMetadata` is plain JSON, and everything in this package accepts it
  in place of a definition.
- **The response** carries the rows and the total. This package defines no
  envelope; the page passes `total` to
  [`state.table()`](state.md#driving-a-table).

## Where the pieces came from

| v0, in `@privaty/ui-tables`                                                          | First v1 draft, in the tables spec                                | Now                                                                                                   |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `FilterBar` with private chip, search and preset state                               | `FilterBar` as a view of a bound `queryValue`                     | [`FilterBar`](components/filter-bar.md) as a view of a query state                                    |
| `query` (the definition) on `Table` and `FilterBar`                                  | `definition` on both                                              | `definition` in the state's options, once                                                             |
| `queryValue` on `Table`, `value` on `FilterBar`                                      | `queryValue`, bindable, on both                                   | The state's `value`; the table gets `sort`, `page`, `pageSize`                                        |
| `presetState`, bindable                                                              | `presetsWhere`, `presetStateOf`, `withPreset`                     | `presets` in the state's options; `state.presetState`, `state.setPreset`                              |
| `search: { field, placeholder }` on `FilterBar`                                      | `searchFields`, `searchDebounce` on `FilterBar`                   | `searchFields`, `searchDebounce` in the state's options; `state.search()` for a field outside the bar |
| Server sorting when a query definition was present                                   | `processing="server"` on `Table`                                  | `processing="external"`, part of `state.table()`                                                      |
| Client sorting inside `Table`                                                        | Client processing through the engine's array converter in `Table` | `state.apply(rows)`                                                                                   |
| —                                                                                    | "No URL helper": a recipe of a few lines per page                 | `url` in the state's options; `queryParam` for SvelteKit                                              |
| The starting value had to be built by hand with the presets' fragments and a `limit` | The same, with a development warning                              | The state builds its own starting value                                                               |

## Decisions

- **A package of its own** (decided 2026-12-01; D28). The filter bar is
  not a table feature and the engine is not user interface (D29). Putting the bar with
  the engine would drag Svelte into a package meant to be implemented in
  other languages; leaving it in tables made every table carry query.
- **One state object per list view.** The first v1 draft bound one query
  value to a table and a filter bar and had each write its own part. That
  needed rules about who writes what, forbade writes at mount, and left
  starting values, presets and the URL to the page. An object that owns
  the value has one place for all of it, and its hand-outs are plain props
  in the same spirit as the forms controller's wiring.
- **The table binding is props, not an import.** Tables stays free of
  query, and this package stays free of tables; a type test holds the two
  together.
- **No components for search and pagination.** They would wrap one core
  tag each. The state hands out the props instead.
- **The state does not fetch.** How rows are loaded differs per project
  (a load function, a resource, a cache). What is constant is the value to
  ask with, so that is what the state owns.
- **Address-bar support is in 1.0, behind a two-function binding.** The
  first draft left it out as a per-page recipe. Every list in an
  API-backed app wants a shareable URL and a back button that works, and
  the recipe has sharp edges (validation, the starting value, server
  rendering). The main entry stays router-free; the SvelteKit helper is a
  separate entry.
- **The API is the master of validation.** The state keeps its value valid
  so the user sees problems early; nothing here is trusted by the server.

## Open questions

Each has a leaning, which is what gets built unless it is changed. Further
questions are in the individual documents.

| #   | Question                                                                                                        | Leaning                                                                                                                       |
| --- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| QU1 | Is the package name `@privaty/ui-query` right, given that the engine keeps `@privaty/query` until it moves out? | Yes. It follows `ui-forms`, `ui-tables`, `ui-layouts`. Revisit only if the engine is renamed when it becomes its own project. |
| QU2 | Should the SvelteKit address-bar helper be 1.0, or wait until two projects have written the binding by hand?    | 1.0. The usual front end is SvelteKit, and the helper is the part with the sharp edges.                                       |
| QU3 | Should the package ship a testing entry?                                                                        | Not in 1.0. The state is a plain object made from a definition; tests create a real one.                                      |
