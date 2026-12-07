# Data model

Status: Built (2026-12-07) · Tier 1.0 · Phase 1–2 · v0: `rows`, `RowsSource`,
`rowKey`, the loading veil and the empty row inside `Table`; client
sorting inside `Table`; server sorting through a query definition

## Purpose

What a [`Table`](components/table.md) shows and where it comes from: the
rows, how a row is identified, the order and the page as plain state, who
sorts and pages, and what the table shows while rows are loading or when
there are none.

The table knows nothing about filters and nothing about the query package
(decided 2026-12-01;
[D28](../README.md#decisions-so-far)). It shows the rows it is given. Its sort
and page state are ordinary bindable props, so anything can drive them: the
page's own code, a URL, or the query state of
[`@privaty/ui-query`](../query-ui/README.md), which hands a table these
props as one spread.

## API

### Types

```ts
type TableSortDirection = "asc" | "desc";

/** One column the rows are ordered by. */
interface TableSortTerm {
  /** The column's `sortField`, else its `field`. */
  field: string;
  direction: TableSortDirection;
}

/** Who sorts and pages. */
type TableProcessing = "internal" | "external";

/** Rows that arrive later and can be reloaded. */
interface TableRowsSource<Row> {
  /** `undefined` or `null` until the first load has finished. */
  readonly current: readonly Row[] | null | undefined;
  /** True during the first load and during every reload. */
  readonly loading: boolean;
}

type TableRows<Row> = readonly Row[] | TableRowsSource<Row>;

/** The row type of whatever `rows` accepts. */
type TableRowOf<Rows> = /* Row of an array or a TableRowsSource */;

type TablePageChangeReason = "page" | "page-size" | "sort" | "correction";
```

- `TableRowsSource` is structural: any object with those two reactive
  properties is one. A resource the page builds around its API client
  fits, and so does a SvelteKit remote query. Nothing in this package
  imports a framework or a data library.
- `TableRowOf` saves writing the row type twice:
  `type Product = TableRowOf<typeof products>`.
- `TableSortTerm` has the same members as an order term of the query
  package's wire format, on purpose, so the two map one to one. This
  package does not import that type.
- The `Key` type is [core's](../conventions.md#shared-types).

### Props on `Table`

The data-related props, specified here and listed again in
[`Table`](components/table.md#props).

| Prop              | Type                       | Default           | Notes                                                                                                                                     |
| ----------------- | -------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `rows`            | `TableRows<Row>`           | required          | An array or a source.                                                                                                                     |
| `rowKey`          | `(row: Row) => Key`        | `(row) => row.id` | A stable, unique identity per row.                                                                                                        |
| `loading`         | `boolean`                  | `false`           | Rows are being reloaded. A source reports this itself; the prop is for arrays.                                                            |
| `processing`      | `TableProcessing`          | `"internal"`      | Who sorts and pages. See [Processing](#processing).                                                                                       |
| `sort`            | `readonly TableSortTerm[]` | `[]`              | Bindable. The order. One term in 1.0. The table never mutates the list; it writes a new one.                                              |
| `paginated`       | `boolean`                  | `false`           | Show the rows one page at a time, with a pagination control under the table.                                                              |
| `page`            | `number`                   | `1`               | Bindable. The current page, counted from 1.                                                                                               |
| `pageSize`        | `number`                   | `25`              | Bindable. Rows per page.                                                                                                                  |
| `pageSizeOptions` | `readonly number[]`        | —                 | Offers a page-size choice, as on core's [`Pagination`](../core/components/pagination.md).                                                 |
| `total`           | `number`                   | —                 | How many rows there are in all, before paging. Needed under external processing; ignored under internal, where the table counts its rows. |
| `filtered`        | `boolean`                  | `false`           | The rows are a filtered subset. Changes the empty title, nothing else. See [Empty](#empty).                                               |

`sort`, `page` and `pageSize` accept `undefined`, read as the value in the
Default column. None has a declared fallback
([conventions §4](../conventions.md#empty-values)).

### Callbacks on `Table`

| Callback           | Arguments                                   | Notes                                                                         |
| ------------------ | ------------------------------------------- | ----------------------------------------------------------------------------- |
| `onsortchange`     | `(sort, { field, direction })`              | A header was pressed. `direction` is `null` when the press removed the order. |
| `onpagechange`     | `(page, { reason: TablePageChangeReason })` | The table wrote `page`.                                                       |
| `onpagesizechange` | `(pageSize, {})`                            | A page size was chosen.                                                       |

These three bindable props, their callbacks, `total`, `filtered`,
`loading`, `paginated`, `pageSizeOptions` and `processing` are the whole
surface another package needs to drive a table. They can be spread as one object: a prop
given as a plain value with its callback, and no binding, is the
conventions' [pass and listen](../conventions.md#three-ways-to-hold-state)
mode.

## Behavior

### Rows

| `rows` is | Rows shown                                        | Loading                                       |
| --------- | ------------------------------------------------- | --------------------------------------------- |
| An array  | The array                                         | The `loading` prop                            |
| A source  | Its `current`; none until the first load finishes | The source's `loading`, or the `loading` prop |

- Rows are never mutated. Sorting and paging work on copies.
- A source that has not loaded yet renders the table with its header and
  the loading state, on the server too. To server-render the rows
  themselves, load them before rendering and pass the array.
- **Never wrap a table in a conditional or an await block to show a
  loading state.** The table staying mounted is what keeps scroll
  position, expanded rows and an open editor across a reload. Carried over
  from v0, where exactly that wrapping made the loading state unreachable.

### Row keys

- `rowKey` must return the same key for the same row across reloads, and
  different keys for different rows. Expansion, selection, the open editor
  and in-flight deletes all refer to rows by key.
- Without `rowKey`, the row's `id` property is used. Development warning:
  a row without a key, and two rows with the same key.

### Processing

One prop says who turns the sort and page state into the rows on screen.
Everything else about the table (its props, its headers, its pagination)
is identical in both modes.

| `processing` | The table                                                                                     | `rows` holds                            |
| ------------ | --------------------------------------------------------------------------------------------- | --------------------------------------- |
| `"internal"` | Sorts the rows by `sort`, using each column's own comparison, and shows the slice for `page`. | Every row.                              |
| `"external"` | Shows the rows as given, in the order given, and only reports what the user asked for.        | The rows for the current sort and page. |

- **Internal** is for rows the page holds in full. The total is the number
  of rows given.
- **External** is for rows that something else has already ordered and
  sliced: an API that received the sort and the page, or code that applied
  them in the browser. The table never reorders or slices under external
  processing. The total is the `total` prop.
- **Filtering is not the table's concern in either mode.** A table shows
  the rows it is given. A page that filters passes the filtered rows; with
  [`@privaty/ui-query`](../query-ui/README.md) the query state does the
  filtering, or sends the filter to the API, and the table sees the
  result.

### Sorting

- A column with `sortable` has a header that is a button. Pressing it
  cycles that column: ascending, descending, not sorted.
- One column is sorted at a time in 1.0. Pressing another column's header
  starts that column at ascending.

  | Press                       | `sort` becomes                                         |
  | --------------------------- | ------------------------------------------------------ |
  | An unsorted sortable header | One term: the column's sort field, `direction: "asc"`. |
  | The same header again       | The same term with `direction: "desc"`.                |
  | A third time                | `[]`.                                                  |

- A column's sort field is its `sortField`, else its `field`
  ([`Column`](components/column.md#props)). `sortField` lets a column that
  shows a joined value (a supplier's name) report the name the API sorts
  by.
- **Reading.** Each term of `sort` is matched to the column whose sort
  field it names; that header shows the term's direction and carries
  `aria-sort`. A term that matches no column shows nowhere. With several
  terms (a value set from outside), every matching header shows its
  direction; the next press on any header replaces them all with one
  term, in 1.0.
- **Internal processing** compares rows by the sorted column's `compare`
  when it has one, else by its accessor's values: numbers and `Date`s
  numerically, everything else as text in the
  [config](../core/foundations/config.md#locale) locale. Empty values
  (`null`, `undefined`) come after every value in ascending order and
  before every value in descending order. A term that matches no column
  cannot be applied and is ignored, with a development warning.
- **External processing** changes nothing about the rows: the press
  writes `sort`, calls `onsortchange`, and the rows follow when whoever
  provides them has reordered them.
- A change of order returns to the first page: the table writes `page`
  (`reason: "sort"`) after writing `sort`. A change of page size does
  not; see [Paging](#paging).
- The sorted header shows the direction with the `sortAscending` or
  `sortDescending` icon; an unsorted sortable header shows a dimmed
  indicator on hover and focus.
- A change of order is announced
  ([Announcements](#announcements)).

**Tier 1.x: several columns.** `Shift` with a press, or a second press
through a header menu on touch, adds the column to the order instead of
replacing it; each sorted header then shows its position. `sort` is
already a list, so nothing in the API changes.

### Paging

With `paginated`, the table shows one page and renders core's
[`Pagination`](../core/components/pagination.md) under the scrolling
region, outside it, so it stays in place while rows scroll.

- The control shows `page` and `pageSize` and writes them:

  | Action             | Written                                                                                 |
  | ------------------ | --------------------------------------------------------------------------------------- |
  | Choose a page      | `page` (`reason: "page"`).                                                              |
  | Choose a page size | `pageSize`, then `page`, recalculated to keep the user's place (`reason: "page-size"`). |

- **A page-size change keeps the user's place.** The page becomes
  `floor((page − 1) × oldSize / newSize) + 1`, so the first row that was
  shown is still on the page. This is the rule of core's
  [`Pagination`](../core/components/pagination.md#page-size), which
  the table renders, so the control and the table never disagree about
  where a size change lands.

- **Internal processing.** The table slices the sorted rows itself. The
  total is the number of rows.
- **External processing.** The rows given are the page. The number of
  pages comes from `total`.
- **Row summary.** When the total is known, the pagination bar shows which
  rows are on screen, before the pagination control:
  `labels.table.rowSummary(from, to, total)` ("26–50 of 312"). The table
  renders it itself; core's `Pagination` has none. It is plain text and is
  not announced: a page change is announced by the pagination control.
- The control is disabled while rows are loading.
- **A page that no longer exists.** When the total is known and `page`
  lies beyond the last page (the last row of the last page was deleted, a
  reload returned fewer rows), the table writes the last page
  (`reason: "correction"`) and calls `onpagechange`. This is the one write
  and the one callback of the table that no press caused, a recorded
  exception to the conventions ([Decisions](#decisions)).
- **External processing needs a total.** Without `total` the number of
  pages is unknown: the pagination control is not rendered, and that is a
  development warning ([TA8](#open-questions)).
- Expanded and selected keys of rows that are not on the current page are
  kept, and take effect again when their rows return.

### Loading

The scrolling region is wrapped in core's
[`LoadingOverlay`](../core/components/loading-overlay.md), `loading` while
the rows are loading. Everything it specifies applies: the rows become
inert at once, the veil appears after the spinner delay, the content stays
mounted, the spinner stays in view, and focus is kept.

- **First load** (a source with no `current` yet): the header renders, the
  body is empty, the overlay is loading. The empty state is not shown.
- **Reload**: the previous rows stay visible under the veil until the new
  ones arrive. Under external processing this is the time between a press
  on a header or a page and the arrival of the rows for it; the page sets
  `loading` for that time.
- The overlay's label is `labels.table.loading`.
- The pagination control is outside the overlay; it is disabled while
  loading.
- An open editor row is inside the overlay and is inert during a reload.
  Its draft is kept.

### Empty

When there are no rows to show and nothing is loading, the body holds
core's [`EmptyState`](../core/components/empty-state.md) in place of rows.

| Situation                   | Title                        |
| --------------------------- | ---------------------------- |
| No rows, `filtered` not set | `labels.table.empty`         |
| No rows, `filtered` set     | `labels.table.emptyFiltered` |

- `filtered` is a plain fact the page states about the rows it passes. It
  exists because "No rows" is misleading when rows exist and a filter
  hides them. The table does not know what the filter is.
- It is centered in the visible part of the table, not in the table's
  full scrolling width, and stays there while the header is scrolled
  sideways.
- It is not shown while rows are loading: still loading is not "no rows".
- It is not shown while the create editor is open: "No rows" next to a row
  being created would be wrong.
- The `empty` snippet replaces it
  ([`Table`](components/table.md#snippets)), for a message with an action.
- Its `size` is `sm` when the table's own `density` prop is `"compact"`,
  and `md` otherwise. A density set around the table is a CSS scope the
  table cannot read ([density](../core/foundations/density.md#rules)), so
  only the prop counts.

### Announcements

Announced politely through core's
[announcer](../core/engines/announcer.md). The table renders no live
region of its own.

| When                               | Text                                                                                                                         |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| The order changes through a header | `labels.table.sorted(label, direction)`, or `labels.table.unsorted`                                                          |
| A load finishes                    | `labels.table.rowCount(total)`: the total when known, else the number of rows shown. The first load of a rows source is one. |
| Rows start loading                 | `labels.table.loading`, by the [`LoadingOverlay`](../core/components/loading-overlay.md), once the spinner delay has passed  |

Not announced: the first render of rows that are there from the start,
and a page change (the pagination control
announces its own page).

### Server rendering

Rows, the sorted header and the current page render on the server from the
props. Nothing is written during rendering.

## Decisions

- **The table does not know about query** (decided 2026-12-01; D28). An earlier
  draft gave `Table` a query definition and a query value and had it share
  them with a filter bar. Many tables need no filter, and the coupling
  pulled a second package and its vocabulary into every table. The table
  now has neutral state; the filter bar and the query binding live in
  [`@privaty/ui-query`](../query-ui/README.md), which supplies a table
  with these props.
- **`sort`, `page` and `pageSize` are bindable props with change
  callbacks**, like every other piece of state in the family. The earlier
  draft argued against separate props because they would have been a
  second truth next to the query value; without the query value they are
  the only truth.
- **`processing` is `internal` or `external`, not `client` or `server`.**
  The work that happens elsewhere may happen in the browser too (the query
  state applying a query to rows held in memory), so the names say whether
  the table does it, not where.
- **One prop for sorting and paging together.** Sorting inside the table
  over rows paged elsewhere would order one page, which is never what is
  meant. The other mix (rows sorted elsewhere, paged by the table) is a
  page passing sorted rows to an internal table with no sortable columns.
- **`filtered` is a boolean, and the only thing the table knows about
  filtering.** It buys the right empty title without the table
  understanding a filter.
- **Internal is the default.** A table given an array should just work,
  and a table whose rows come from an API has to be wired up either way.
- **A plain array or a source; the total is its own prop.** The earlier
  draft also accepted a page object of rows and total, because the query
  package's array converter returns one. The total now arrives with the
  rest of the state that drives the table.
- **The table moves the page itself on a change of order or page size.**
  A new order returns to page 1; a new page size recalculates the page so
  the first row shown stays on it, which is core `Pagination`'s rule. It
  is the only one who knows the press happened, and a consumer who binds
  `page` should not have to remember either rule.
- **The page correction is an exception to "callbacks fire only for
  changes the user caused"** ([conventions §4](../conventions.md#change-callbacks)).
  When the last page disappears under the user, the table writes the new
  last page and calls `onpagechange` with `reason: "correction"`. Without
  the write the user would look at an empty page; without the callback, a
  page that passes `page` as a plain value (the query state's spread does)
  would never learn of it. The `reason` is what lets a listener tell it
  from a press.
- **Core's overlay and empty state.** v0 tables built both, with a good
  deal of measuring to keep them in view. That behavior is now specified
  once, in core.
- **Announcements go through core's announcer.** v0 tables kept their own
  always-mounted live region; one announcer for the page replaces one per
  table.
- **The row summary is the table's, not `Pagination`'s.** The table knows
  the total and the rows on screen; core's control stays a page chooser.
- **`rowKey` defaults to `id`.** Nearly every row has one; v0 required
  the prop on every table.

- **Found while building phase 1** (2026-12-06):
  - **The first load of a rows source ends like any other**, with the
    row count announced. The overlay said that rows were loading, and
    silence after that says nothing. Rows that are there when the table
    is first rendered are not announced.
  - **`loading` is true for a source that has no rows yet**, whatever its
    own `loading` says: a source with nothing in `current` has not
    loaded.
  - **`fakeRowsSource`** is made with rows, or with none and its first
    load on its way. `start()` begins a load, `finish(rows?)` ends it and
    keeps the rows that were there when it is given none, and `set(rows)`
    changes them with no load.

- **Found while building phase 2** (2026-12-07):
  - **The table works out the page for a new page size itself**, by the
    rule above, and writes it with `reason: "page-size"`. Core's
    `Pagination` reports the same page a moment later, which the table
    then holds already: one callback, with the right reason.
  - **A term is matched to a column by its sort field whether or not the
    column is `sortable`.** A column that is no control shows the
    direction of an order set from outside, and internal processing
    sorts by it. Several terms are applied in turn.
  - **Text is compared by `Intl.Collator` in the config locale.** A
    server and a browser without one may order accented text
    differently, and the rows change places as the page hydrates: a
    project that sorts text in a table it renders on a server sets the
    locale.
  - **The page that is shown is the page asked for, held to the pages
    there are**, on a server too, where nothing is written. The
    correction is the write that follows in the browser, and only where
    the pagination shows.
  - **The total of rows that are still loading is not known.** A source
    without `current` corrects no page, and shows no row summary. The
    pagination bar is there from the start with its controls
    unavailable, so nothing moves when the rows arrive.
  - **No row summary without a row on screen.** "0–0 of 0" says less
    than the empty state above it.
  - **A load that changes the pages is said twice over**: the table says
    its rows, and core's `Pagination` its page, as it does whenever its
    status changes.
  - **`defaults.Column` takes `sortable`**, beside `align`.

## Acceptance checklist

- [x] An array and a source each render their rows; a source without
      `current` renders the header and the loading state, on the server
      too.
- [x] Rows are never mutated by sorting or paging.
- [x] Header presses write the three steps of the cycle to `sort` and call
      `onsortchange`; a value set from outside is shown on the matching
      headers; a term for no column is shown nowhere.
- [x] Internal processing sorts by `compare`, else by accessor values,
      with empty values after every value ascending and before every value
      descending, and slices by `page` and `pageSize`.
- [x] External processing renders the rows in the order given for every
      `sort` and `page`, and never slices.
- [x] Changing `processing` changes nothing about headers, pagination or
      the callbacks fired.
- [x] A change of order returns `page` to 1; a change of page size
      recalculates `page` so the first row shown stays on it, as core's
      `Pagination` does; each reports its reason.
- [x] `sort`, `page` and `pageSize` each work bound, set from outside, and
      passed as a plain value with their callback.
- [x] `paginated` renders the pagination control outside the scrolling
      region.
- [x] The row summary shows the range on screen and the total when the
      total is known, and nothing otherwise.
- [x] A current page beyond the last one is corrected to the last one,
      with `onpagechange` and `reason: "correction"`; no other callback
      fires without a press.
- [x] External processing without `total` renders no pagination and warns.
- [x] The loading overlay covers first load and reload; rows stay mounted;
      the empty state never shows while loading or while creating.
      _Phase 1: first load and reload; the rows stay; no empty state while
      loading. Creating comes with phase 4._
      _Phase 4: a table without rows says so until a row is added, and again once that is let go._
- [x] The empty title follows `filtered`; the `empty` snippet replaces it;
      it stays centered in view under horizontal scroll.
- [x] Sorting and a finished reload are announced through core's
      announcer; first render and page changes are not; the table renders
      no live region.
      _The pagination control says its own page, as core specifies, also when
      a load changes how many pages there are._
- [x] The empty state is `sm` only when the table's own `density` is
      `"compact"`.
- [x] Development warnings: missing key, duplicate key, a sort term no
      column can apply under internal processing, external paging without
      a total.
- [x] The package imports nothing from `@privaty/query`.

## Open questions

| #    | Question                                                                                                                  | Leaning                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| TA6  | Should `rowKey` default to `row.id`, or stay required as in v0?                                                           | Default to `id`, with a development warning when a row has none.                                          |
| TA8  | Should pagination work without a total (previous and next only), for APIs that do not count?                              | Not in 1.0. It needs a mode core's `Pagination` does not have. Add both together when a project needs it. |
| TA29 | Should `sort` under internal processing accept a term for a field no column shows, with a `compare` given some other way? | No. Internal sorting is by a column. A page that needs more sorts its array and passes it.                |
