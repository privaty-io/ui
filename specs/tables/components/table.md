# Table

Status: Built (2026-12-07) · Tier 1.0 · Phase 1–4 · v0: `Table`, reworked

## Purpose

Shows rows of data in columns, with a header that stays in view, sorting,
paging, a detail area per row, and inline editing. Its columns are
declared as [`Column`](./column.md) children.

This document covers the component: its markup, layout, expansion,
selection, accessibility and styling. Two things it does are specified
in their own documents and only summarized here:

| Topic                                                            | Document                     |
| ---------------------------------------------------------------- | ---------------------------- |
| Rows, keys, who sorts and pages, sorting, paging, loading, empty | [Data model](../data.md)     |
| Create, edit and delete                                          | [Row editing](../editing.md) |

The table has no filter and knows nothing about queries. A filter bar, a
search and a query that travels to an API are
[`@privaty/ui-query`](../../query-ui/README.md), which drives a table
through the sort and page props below.

Use something else when:

| Need                                        | Use                                                                  |
| ------------------------------------------- | -------------------------------------------------------------------- |
| A few label and value pairs about one thing | A description list in a core [`Tile`](../../core/components/tile.md) |
| A list of items to pick from                | Core's `Listbox` or `Select`                                         |
| A hierarchy                                 | Core's `Tree`                                                        |
| A spreadsheet                               | Not supported ([scope](../README.md#scope))                          |

## Anatomy

| Part           | `data-ui`              | Element    | Notes                                                                                                                                                   |
| -------------- | ---------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Root           | `table`                | `<div>`    | Takes `class`. Fills its container's height.                                                                                                            |
| Overlay        | `loading-overlay`      | `<div>`    | Core's [`LoadingOverlay`](../../core/components/loading-overlay.md) around the scrolling region.                                                        |
| Scroll         | `table.scroll`         | `<div>`    | The scrolling region: core's [`ScrollArea`](../../core/components/scroll-area.md), both axes.                                                           |
| Table          | `table.table`          | `<table>`  | The target element.                                                                                                                                     |
| Head           | `table.head`           | `<thead>`  | Stays at the top of the scrolling region.                                                                                                               |
| Group row      | `table.group-row`      | `<tr>`     | When any column has a `group`.                                                                                                                          |
| Group header   | `table.group-header`   | `<th>`     | `scope="colgroup"`, spanning its columns. Over a column that has no group, or has left it for an edge, an empty `<td>`.                                 |
| Group label    | `table.group-label`    | `<span>`   | The text of a group header. Stays in view for as long as one of the group's columns is.                                                                 |
| Header row     | `table.header-row`     | `<tr>`     |                                                                                                                                                         |
| Header         | `table.header`         | `<th>`     | `scope="col"`. One per column.                                                                                                                          |
| Sort button    | `table.sort`           | `<button>` | Inside the header of a sortable column. Holds the label.                                                                                                |
| Sort icon      | `table.sort-icon`      | icon       |                                                                                                                                                         |
| Header label   | `table.header-label`   | `<span>`   | In the header of a required column that is edited: the label and the marker in one box, so the marker stands beside a label that clips.                 |
| Marker         | `field.marker`         | `<span>`   | In the header of a required column, with visually hidden "required" text beside it ([editing](../editing.md#labels-and-required-columns)).              |
| Select header  | `table.select-header`  | `<th>`     | Tier 1.x. Holds the select-all checkbox.                                                                                                                |
| Toggle header  | `table.toggle-header`  | `<th>`     | When `detail` is given. A visually hidden name.                                                                                                         |
| Actions header | `table.actions-header` | `<th>`     | When the table has an actions column. Holds the Add action.                                                                                             |
| Body           | `table.body`           | `<tbody>`  |                                                                                                                                                         |
| Row            | `table.row`            | `<tr>`     | A display row, the create row or an edit row.                                                                                                           |
| Cell           | `table.cell`           | `<td>`     | `<th scope="row">` in a [row header](./column.md#props) column.                                                                                         |
| Select cell    | `table.select-cell`    | `<td>`     | Tier 1.x. Holds the row's checkbox.                                                                                                                     |
| Toggle cell    | `table.toggle-cell`    | `<td>`     |                                                                                                                                                         |
| Toggle         | `table.toggle`         | `<button>` | Opens and closes the row's detail.                                                                                                                      |
| Actions        | `table.actions`        | `<td>`     | Row actions; in an editor row, the form and its actions.                                                                                                |
| Detail row     | `table.detail-row`     | `<tr>`     | Directly after its row, while open.                                                                                                                     |
| Detail         | `table.detail`         | `<td>`     | Spans every column. Holds the `detail` snippet.                                                                                                         |
| Message row    | `table.message-row`    | `<tr>`     | Under an editor row, while its form has a form-level message.                                                                                           |
| Empty          | `table.empty`          | `<td>`     | Spans every column. Holds core's [`EmptyState`](../../core/components/empty-state.md) or the `empty` snippet.                                           |
| Foot           | `table.foot`           | `<tfoot>`  | When any column has a `summary`. Stays at the bottom of the scrolling region.                                                                           |
| Summary cell   | `table.summary`        | `<td>`     |                                                                                                                                                         |
| Pagination     | `table.pagination`     | `<div>`    | When `paginated`. The bar under the scrolling region, outside it. Holds the row summary and core's [`Pagination`](../../core/components/pagination.md). |
| Row summary    | `table.row-summary`    | `<p>`      | In the pagination bar, when the total is known ([paging](../data.md#paging)).                                                                           |

Column order in the markup is the order on screen, pinned columns
included, so reading order and visual order agree.

## API

### Types

```ts
type TableProcessing = "internal" | "external";
type TableSelectionMode = "none" | "single" | "multiple"; // tier 1.x
```

`TableRows`, `TableRowsSource`, `TableRowOf`, `TableSortTerm`, `TableSortDirection`
and `TablePageChangeReason` are in the [data model](../data.md#types);
`TableEditing` and the editing types in
[row editing](../editing.md#types).

The component is generic over `Row`, inferred from `rows`.

### Props

Rest props go to the `<table>`. The props type extends
`HTMLTableAttributes`. The table has no `label` prop: name it with
`aria-label`, or with `aria-labelledby` pointing at a visible heading
([Accessibility](#accessibility)).

**Data** — specified in the [data model](../data.md#props-on-table).

| Prop              | Type                       | Default           | Notes                                                          |
| ----------------- | -------------------------- | ----------------- | -------------------------------------------------------------- |
| `rows`            | `TableRows<Row>`           | required          | An array or a rows source.                                     |
| `rowKey`          | `(row: Row) => Key`        | `(row) => row.id` | Identity of a row.                                             |
| `loading`         | `boolean`                  | `false`           | Rows are being reloaded.                                       |
| `processing`      | `TableProcessing`          | `"internal"`      | Whether the table sorts and pages, or shows the rows as given. |
| `sort`            | `readonly TableSortTerm[]` | `[]`              | Bindable. The order.                                           |
| `paginated`       | `boolean`                  | `false`           | One page at a time, with a pagination control.                 |
| `page`            | `number`                   | `1`               | Bindable. The current page, counted from 1.                    |
| `pageSize`        | `number`                   | `25`              | Bindable. Rows per page.                                       |
| `pageSizeOptions` | `readonly number[]`        | —                 | Offers a page-size choice.                                     |
| `total`           | `number`                   | —                 | Rows in all, before paging. Needed under external processing.  |
| `filtered`        | `boolean`                  | `false`           | The rows are a filtered subset; changes the empty title.       |

**State**

| Prop            | Type                    | Default  | Notes                                                                                                                                        |
| --------------- | ----------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `expanded`      | `Key[]`                 | `[]`     | Bindable. Keys of the rows whose detail is open.                                                                                             |
| `editing`       | `TableEditing`          | `null`   | Bindable. The open editor ([editing](../editing.md)).                                                                                        |
| `selectionMode` | `TableSelectionMode`    | `"none"` | Tier 1.x. See [Row selection](#row-selection).                                                                                               |
| `selected`      | `Key[]`                 | `[]`     | Tier 1.x. Bindable. Keys of the selected rows.                                                                                               |
| `selectable`    | `(row: Row) => boolean` | —        | Tier 1.x. Rows for which it returns `false` cannot be selected.                                                                              |
| `controller`    | `TableController`       | —        | Holds the table's state instead of the props. A state prop that is passed as well wins for that prop ([controller](../controller.md#state)). |

**Editing** — specified in [row editing](../editing.md#props-on-table).

| Prop                   | Type                                                                            | Default           | Notes                                                                               |
| ---------------------- | ------------------------------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------- |
| `editorSchema`         | a Standard Schema                                                               | —                 | Checks an editor's values in the browser before `oncreate` or `onupdate`. Optional. |
| `editorForm`           | `(row: Row \| undefined) => FormController`                                     | —                 | The alternative to the handlers: supplies each session's form.                      |
| `creatable`            | `boolean`                                                                       | by what is given  | Rows can be created.                                                                |
| `editable`             | `boolean`                                                                       | by what is given  | Rows can be edited.                                                                 |
| `editorLabelPlacement` | core's `LabelPlacement`                                                         | `"floating"`      | How editor controls show their label.                                               |
| `saveEnabledWhen`      | the forms package's `SubmitButtonEnabledWhen`                                   | as `SubmitButton` | The gate of the save action, together with `form.ready`.                            |
| `confirmDelete`        | `boolean \| TableDeleteConfirmation \| ((row: Row) => TableDeleteConfirmation)` | `true`            | Ask before deleting; optionally require a typed phrase.                             |

**Appearance and layout**

| Prop            | Type                                                       | Default      | Notes                                                                                             |
| --------------- | ---------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------- |
| `density`       | `Density`                                                  | from context | See [Density](#density).                                                                          |
| `initialColumn` | `string`                                                   | —            | Field of the column to scroll to at first mount. See [Horizontal position](#horizontal-position). |
| `actionsWidth`  | `string`                                                   | —            | CSS length for the actions column. Without it the column fits its content.                        |
| `class`         | `ClassValue`                                               | —            | Root.                                                                                             |
| `classes`       | parts: every part in Anatomy except `overlay` and `marker` | —            | In camelCase: `groupHeader`, `sortIcon`, `detailRow`, `rowSummary`.                               |
| `ref`           | `HTMLTableElement \| null`                                 | `null`       | Bindable. The `<table>`.                                                                          |

### Snippets

| Snippet       | Arguments                  | Notes                                                                                                                                                                       |
| ------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`    | —                          | Required. The [`Column`](./column.md)s. Nothing else belongs here.                                                                                                          |
| `detail`      | `({ row, key })`           | Its presence makes rows expandable. Rendered under an expanded row.                                                                                                         |
| `actions`     | `({ row, key, defaults })` | Replaces the content of a display row's actions cell. `defaults` is a snippet that renders the built-in Edit and Delete actions; render it among your own, or leave it out. |
| `empty`       | `({ filtered })`           | Replaces the default empty state. `filtered` is the table's prop of that name.                                                                                              |
| `formContent` | `({ form, row, mode })`    | Rendered inside an editor session's form element ([row editing](../editing.md#snippets-on-table)).                                                                          |

```svelte
<!-- inline -->
<Table rows={suppliers}>
  <Column field="name" label="Name" />

  {#snippet detail({ row })}
    <SupplierContacts supplier={row} />
  {/snippet}
</Table>

<!-- as an attribute -->
{#snippet contacts({ row })}
  <SupplierContacts supplier={row} />
{/snippet}

<Table rows={suppliers} detail={contacts}>
  <Column field="name" label="Name" />
</Table>
```

### Callbacks

| Callback           | Arguments                      | Notes                                                               |
| ------------------ | ------------------------------ | ------------------------------------------------------------------- |
| `onsortchange`     | `(sort, { field, direction })` | A header was pressed ([data model](../data.md#callbacks-on-table)). |
| `onpagechange`     | `(page, { reason })`           | The table wrote `page`.                                             |
| `onpagesizechange` | `(pageSize, {})`               | A page size was chosen.                                             |
| `onexpandedchange` | `(keys, { key, expanded })`    | A row's detail was opened or closed.                                |
| `onselectedchange` | `(keys, { reason })`           | Tier 1.x. `reason`: `"row"`, `"range"`, `"all"`.                    |
| `oneditingchange`  | `(editing, { reason })`        | [Row editing](../editing.md#callbacks-on-table).                    |

**Handlers** — plain functions the page writes; each may return a promise
([row editing](../editing.md#handlers-on-table)).

| Handler    | Arguments                | Notes                                     |
| ---------- | ------------------------ | ----------------------------------------- |
| `oncreate` | `(values)`               | Saves a new row. Makes rows creatable.    |
| `onupdate` | `(values, { row, key })` | Saves an edited row. Makes rows editable. |
| `ondelete` | `(row)`                  | Deletes a row. Makes rows deletable.      |

### Exported methods

None. State is bindable; the one imperative action, scrolling to a column,
is on the [controller](../controller.md#scrolling-to-a-column).

## Behavior

### Layout

- **Height.** The root fills the height of its container and the rows
  scroll inside it, so the header, the summary and the pagination stay in
  view. Give the container a height. This also holds when the root is a
  flex child: it shrinks to the space it is given without the consumer
  setting `min-height`. In a container with no height of its own, the
  table is as tall as its rows and the page scrolls.
- **Fewer rows than fit.** Rows keep their natural height. The space
  below them is plain surface in the row background; the summary row, if
  any, rests at the bottom edge.
- **Width.** The table is at least as wide as its container. When the
  columns need more, the region scrolls sideways.
- **Column widths.** A column with a `width` has exactly that width. A
  column without one is as wide as its widest content. Where every
  column has a `width` and together they are narrower than the
  container, the table still fills the container and the browser shares
  what is left among them: a column without a `width` is what takes it.
- **Text does not wrap** in header and body cells. A cell whose column
  has a `width` clips its text with core's
  [`Truncate`](../../core/components/truncate.md), which offers the full
  text only when it is actually clipped, and makes a clipped cell a tab
  stop so the full text can be read with the keyboard
  ([`Column`](./column.md#the-value-and-the-cell) can switch that off).
  The detail area and the empty state wrap normally.
- **The header** (group row and header row) stays at the top of the
  scrolling region. **The summary row** stays at the bottom.
- **Pinned columns** stay at their edge while the rest scrolls sideways
  ([`Column`](./column.md#pinning)). The detail toggle column is always
  pinned to the start, and the actions column to the end except in a
  narrow container ([Small screens](#small-screens)). A line marks the
  boundary between pinned and scrolling columns.
- **The frame.** The root draws the outer border, and the scrollbars sit
  inside it.
- Things that span the table (the detail area, the empty state, a form
  message) stay within the visible width and do not ride along with the
  horizontal scroll.

### Density

`density` sets core's `data-ui-density` attribute on the root, and that is
all it does ([density](../../core/foundations/density.md)). Row height,
cell padding and text size follow from the scope through tokens, and so
does every control rendered inside the table: editor inputs, row actions,
the pagination. Without the prop the table is in whatever density
surrounds it.

### Sorting, paging, loading, empty

As the [data model](../data.md) specifies: sortable headers cycle
ascending, descending, off; `paginated` adds the pagination control; the
scrolling region is under a loading overlay while rows load; an empty
table shows an empty state.

### Expandable rows

Giving a `detail` snippet makes every row expandable.

- A toggle column is added before the first column. Each row's toggle
  opens and closes that row's detail; several rows can be open at once.
- The open rows are `expanded`, a list of keys, bindable. A press writes
  the list and calls `onexpandedchange`.
- The detail renders in its own row directly under its row, in one cell
  spanning the table. Any content goes there, another table included.
- The detail area is as wide as the visible part of the table and stays
  put under horizontal scroll. Content wider than that scrolls inside the
  detail area.
- A detail is rendered only while open. Closing it discards its state.
- Expansion is independent of editing: the row being edited can be
  expanded and collapsed.
- The toggle's icon is `chevronRight`, turned downward while open, with a
  short transition from motion tokens; none with reduced motion.
- Keys in `expanded` that match no row shown are kept and have no effect.

### Row actions

The table has an actions column, at the end, when rows are creatable,
editable or deletable ([row editing](../editing.md#what-turns-editing-on)),
or the `actions` snippet is given.

- Its header holds the Add action when rows are creatable; otherwise
  the visible text `labels.table.actions`.
- Display rows show Edit and Delete as the props allow, or the `actions`
  snippet. Each built-in action is a core
  [`IconButton`](../../core/components/icon-button.md), so it has a name
  and a tooltip.
- What the actions do is in [row editing](../editing.md).
- For more than a few custom actions, put a core
  [`Menu`](../../core/components/menu.md) in the `actions` snippet.

### Summary row

When any column has a `summary` snippet, the table has a footer row. Each
column's summary cell renders its snippet; columns without one get an
empty cell ([`Column`](./column.md#snippets)).

### Horizontal position

- `initialColumn` names a column to bring to the start of the scrolling
  part when the table first mounts, so a calendar of many months can open
  on the current one. It glides there (instantly with reduced motion).
- It is applied once. If the user scrolls before it has finished, it is
  abandoned and the user's position stands.
- Later jumps are
  [`controller.scrollToColumn`](../controller.md#scrolling-to-a-column).
- The scroll position is kept across reloads, sorting, paging and
  editing, because none of them remounts the table. An editor that opens
  takes the focus, and the table scrolls as far as its first control
  needs. Something in the scroller is as tall as the table was when it
  was last measured, and holds that height while rows are replaced
  ([Decisions](#decisions)).

### Row selection

Tier 1.x. Specified now so the names are settled.

- `selectionMode="multiple"` adds a checkbox column before everything else,
  pinned to the start. `selected` is the list of selected keys, bindable.
- A row's checkbox toggles that row. `Shift` with a press selects every
  row between the last toggled row and this one.
- **The header checkbox** refers to the rows shown that can be selected:

  | Rows shown that are selected | Header checkbox | Pressing it          |
  | ---------------------------- | --------------- | -------------------- |
  | None                         | Unchecked       | Selects all of them. |
  | Some                         | Mixed           | Selects all of them. |
  | All                          | Checked         | Clears all of them.  |

  It never changes keys of rows that are not shown (other pages), which
  stay in `selected`.

- `selectionMode="single"` has no header checkbox; selecting a row clears
  the previous one.
- `selectable` disables the checkbox of rows it rejects; the header
  checkbox ignores them.
- Selected rows have `data-selected` and the selected-row background.
- The number selected is announced through core's announcer:
  `labels.table.selectedCount(count)`.
- What is done with the selection (a toolbar of bulk actions) is the
  page's.

### Small screens

A table stays a table at every width. It does not turn into cards.

- The region scrolls sideways, by touch as any scrolling area does.
- **Pins give way when there is no room.** The rule is about the table's
  own container, not the viewport: it applies when the container is
  narrower than core's compact width, through the container-query
  variants of the
  [compact breakpoint](../../core/foundations/tokens.md#breakpoint)
  (`@max-ui-compact:`). It is plain CSS, so it holds at first paint.

  | In a compact container       | No editor open                                   | An editor open (`data-editing` on the root)         |
  | ---------------------------- | ------------------------------------------------ | --------------------------------------------------- |
  | The toggle column            | Pinned                                           | Pinned                                              |
  | Data columns pinned to start | Only the first stays pinned                      | None stays pinned                                   |
  | Data columns pinned to end   | Not pinned                                       | Not pinned                                          |
  | The actions column           | Not pinned: it scrolls with the rest, at the end | Pinned in the editor row only; other rows as before |

  At 320 px a pinned toggle, a pinned data column and three pinned actions
  would leave almost nothing to scroll. Releasing the actions column of
  display rows gives the data the width; keeping the editor row's actions
  pinned keeps Save and Cancel in reach, and releasing the data pins while
  editing leaves room for the editors to pass.

- Row actions, toggles and sortable headers have a hit area of at least
  44 by 44 px on coarse pointers; the hit area may exceed the visible
  control.
- Clipped text has no tooltip on touch; `Truncate` makes it reachable as
  its spec says.
- The pagination control switches to its compact form by its own rule.
- Popups opened from inside the table (an editor's select, a row menu)
  become sheets as [core specifies](../../core/engines/presentation.md).

### Server rendering

- Columns register while the table's children render, before the table's
  own markup, on the server too. The first server render therefore has
  every column, in order.
- Rows, an open editor and expanded details render on the server from the
  props. A rows source that has not loaded renders the loading state.
- Nothing in the first render depends on measuring. Pinned columns use
  their declared widths until the client has measured the real ones.

## Keyboard

The table is not a composite widget. Every interactive element in it is
its own tab stop, in reading order.

| Where                         | Key                                               | Action                                                                                                                                                                                           |
| ----------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Anywhere                      | `Tab`, `Shift+Tab`                                | Next or previous tab stop: sortable headers, the Add action, then per row the checkbox, the toggle, any controls in cells, any cell whose text is clipped, the row actions; then the pagination. |
| A clipped cell                | —                                                 | Focusing it shows its full text, as [`Truncate`](../../core/components/truncate.md) specifies. It is a tab stop only while it is clipped.                                                        |
| A sortable header             | `Enter`, `Space`                                  | Cycles that column's order.                                                                                                                                                                      |
| A detail toggle               | `Enter`, `Space`                                  | Opens or closes the row's detail.                                                                                                                                                                |
| A row checkbox (1.x)          | `Space`                                           | Toggles the row. With `Shift`: the range.                                                                                                                                                        |
| A row action                  | `Enter`, `Space`                                  | Activates it.                                                                                                                                                                                    |
| A typed-entry editor          | `Enter`                                           | Saves the editor row ([editing](../editing.md#the-editor-row)).                                                                                                                                  |
| The scrolling region, focused | Arrow keys, `Page Up`, `Page Down`, `Home`, `End` | Scroll, as the browser does. The region is a tab stop only when it overflows and holds nothing focusable, as [`ScrollArea`](../../core/components/scroll-area.md) specifies.                     |

When focus moves to an element behind the sticky header or a pinned
column, the region scrolls so that the element is fully visible beside
them.

## Accessibility

- **A native table**, not a grid. `<table>`, `<thead>`, `<tbody>`,
  `<tfoot>`, `<th>` and `<td>` carry their own roles; none is overridden.
  Screen readers offer their table navigation, and announce a cell with
  its headers.
- **Header associations.** Column headers are `<th scope="col">`. Group
  headers are `<th scope="colgroup">` spanning their columns. The cells
  of a column marked [`rowHeader`](./column.md#props) are
  `<th scope="row">`, so a row is announced by what it is.
- **Name.** `aria-labelledby` on the table names it from a visible
  heading; `aria-label` names it when there is none. Both reach the
  `<table>` as rest props. Development warning when the table has
  neither.
- **Sorting.** The header of a sorted column has `aria-sort="ascending"`
  or `"descending"`. Other headers have no `aria-sort`. The sort control
  is a `<button>` whose name is the column's label; the icon is
  decorative. A change is announced through core's announcer
  ([announcements](../data.md#announcements)).
- **Detail toggle.** A `<button>` with `aria-expanded` and, while open,
  `aria-controls` pointing at the detail row. Its name is
  `labels.table.details` and does not change with the state. The toggle
  column's header has that name too, visually hidden.
- **Row actions.** Icon buttons with names (`labels.table.edit`,
  `labels.table.delete`). When a column is the row header, each action is
  described by that row's header cell (`aria-describedby`), so "Edit" is
  heard with the row it belongs to. The actions column's header text is
  `labels.table.actions`, visually hidden when the Add action is there.
- **Selection** (1.x). Each checkbox is named `labels.table.selectRow`,
  described by the row header; the header checkbox is named
  `labels.table.selectAll` and uses the mixed state. The state is carried
  by the checkboxes, not by `aria-selected`, which does not apply to rows
  of a table.
- **Paged tables.** When the total is known, the table has
  `aria-rowcount` and each row `aria-rowindex`, so a row's position in
  the whole set is announced, not only its position on the page.
- **Loading.** The overlay makes the rows inert and announces
  `labels.table.loading`, as
  [`LoadingOverlay`](../../core/components/loading-overlay.md) specifies.
- **Result counts** are announced when a reload ends, through core's
  announcer
  ([announcements](../data.md#announcements)). The table has no live
  region of its own.
- **Clipped cells.** A cell whose text is clipped is a tab stop while it
  is clipped, so a keyboard user can read the full text; a column can opt
  out with `clippedFocusable={false}` when the same text is available
  elsewhere in the row. In a table of many narrow columns that adds tab
  stops, which is the price of the text being reachable at all.
- **Required columns.** The header of a required column carries visually
  hidden "required" text; the marker glyph is decorative
  ([editing](../editing.md#labels-and-required-columns)).
- **Editors.** Each editor control is named by its column's label;
  required and invalid states and messages are the field's own
  ([editing](../editing.md#labels-and-required-columns)).
- **Focus** is never left on an element that was removed: closing an
  editor, deleting a row and closing a detail each say where focus goes
  ([editing](../editing.md#saving)). Closing a detail that contains focus
  moves focus to its toggle.
- **Color is not the only signal**: the sort direction is an icon, the
  editor row has its actions, a selected row has its checkbox.
- **Forced colors**: the frame, the row lines and the pinned boundary
  stay visible.

**When it would become a grid.** A grid (`role="grid"`, one tab stop,
arrow keys moving between cells) is a different widget: it takes over the
arrow keys from screen-reader table navigation and requires a mode for
using the controls inside a cell. It is right for spreadsheet-like data
entry and wrong for a table that is mostly read, which is what this
component is for. It is not part of 1.0 or 1.x. If it is added later, it
is an explicit mode following the WAI-ARIA grid pattern in full, never a
side effect of another prop.

## Forms

Not a form control: no `name`, no value, nothing submitted by the table
itself. Editor rows contain a form per session, specified in
[row editing](../editing.md#the-form-element). A table may be placed
inside a form; its editors must then not be used, since forms do not
nest. Development warning: a table whose rows are creatable or editable,
rendered inside a `<form>`.

## Styling hooks

**Attributes on the root**: `data-ui="table"`, `data-ui-density` when
`density` is set, `data-loading` while rows load, `data-editing` while an
editor is open.

**Attributes on parts**:

| Part   | Attributes                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Header | `aria-sort`; `data-sortable`; `data-sort` while it holds the sort part; `data-align`; `data-pin` (`start` / `end`); `data-pin-edge` on the column at the pinned boundary; `data-pin-lead` on the first column pinned to the start, the one a narrow container keeps                                                                                                                                                |
| Row    | `data-editing` on an editor row; `data-expanded`; `data-selected` (1.x)                                                                                                                                                                                                                                                                                                                                            |
| Cell   | `data-align`; `data-pin`; `data-pin-edge`; `data-pin-lead`; `data-clip` in a column with a `width`; `data-column` with the column's field. Headers and summary cells carry `data-column` too. `data-editor` on a cell that holds a control, and `data-flush` on it where the editor's labels are hidden. Not `data-field`: that attribute marks the root of a form field in core, and editor cells contain fields. |
| Added  | `data-side` (`toggle` / `actions`) on every cell of the two columns the table adds, in the rows over and under the body too; `data-pin-edge` where no column is pinned beside them. Never `data-pin`: a narrow container releases what has it. `data-adds` on the header of the actions while it holds the Add action.                                                                                             |
| Action | `data-action` on an action the table draws: `add`, `edit`, `delete`, and in an editor `save`, `reset` and `cancel`                                                                                                                                                                                                                                                                                                 |
| Toggle | `aria-expanded`                                                                                                                                                                                                                                                                                                                                                                                                    |

**Recipe** (`recipes.table`):

| Key                                                               | Styles                                                                                                 |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `base`                                                            | The root: frame, radius, surface, the column layout of region and pagination                           |
| `parts.scroll`                                                    | The scrolling region                                                                                   |
| `parts.table`                                                     | The table element: separate borders, text size                                                         |
| `parts.head`, `parts.body`, `parts.foot`                          | The three row groups: the sticky header and footer, the body                                           |
| `parts.groupRow`, `parts.headerRow`                               | The two header rows                                                                                    |
| `parts.groupHeader`, `parts.groupLabel`, `parts.header`           | Header cells: surface, weight, padding, the sticky position; the label of a group, which stays in view |
| `parts.selectHeader`, `parts.toggleHeader`, `parts.actionsHeader` | The headers of the checkbox (1.x), toggle and actions columns                                          |
| `parts.headerLabel`                                               | The label and the marker of a required column's header                                                 |
| `parts.sort`, `parts.sortIcon`                                    | The sort control and its states                                                                        |
| `parts.row`                                                       | Row surface, hover, the editor, expanded and selected states                                           |
| `parts.cell`                                                      | Padding, the row line, alignment, the pinned surface and boundary line                                 |
| `parts.toggleCell`, `parts.toggle`                                | The detail toggle                                                                                      |
| `parts.selectCell`                                                | The checkbox column (1.x)                                                                              |
| `parts.actions`                                                   | The actions cell and the gap between actions                                                           |
| `parts.detailRow`, `parts.detail`                                 | The detail area                                                                                        |
| `parts.messageRow`                                                | The form message row                                                                                   |
| `parts.empty`                                                     | The empty cell                                                                                         |
| `parts.summary`                                                   | Summary cells                                                                                          |
| `parts.pagination`, `parts.rowSummary`                            | The pagination bar and the row summary in it                                                           |

**Component tokens**: `--ui-table-radius`, `--ui-table-border-color`,
`--ui-table-header-surface`, `--ui-table-row-surface`,
`--ui-table-row-hover-surface`, `--ui-table-editor-surface`,
`--ui-table-editor-min-width`,
`--ui-table-selected-surface`, `--ui-table-cell-padding-x`,
`--ui-table-cell-padding-y`, `--ui-table-row-min-height`. The last three
take their values from the shared space tokens, which is how density
reaches them.

Pinned cells need an opaque surface to cover what scrolls under them, so
row surfaces are never transparent.

## Configuration

- `defaults.Table` — default props.
- **Labels** (`labels.table`):

  | Key                                       | Default                                                                                                  |
  | ----------------------------------------- | -------------------------------------------------------------------------------------------------------- |
  | `empty`                                   | `"No rows"`                                                                                              |
  | `emptyFiltered`                           | `"No rows match the filter"`                                                                             |
  | `loading`                                 | `"Loading rows"`                                                                                         |
  | `actions`                                 | `"Actions"`                                                                                              |
  | `details`                                 | `"Details"`                                                                                              |
  | `add`                                     | `"Add row"`                                                                                              |
  | `edit`                                    | `"Edit"`                                                                                                 |
  | `save`                                    | `"Save"`                                                                                                 |
  | `reset`                                   | `"Reset"`                                                                                                |
  | `cancel`                                  | `"Cancel"`                                                                                               |
  | `delete`                                  | `"Delete"`                                                                                               |
  | `deleteTitle`                             | `"Delete this row?"`                                                                                     |
  | `deleteDescription`                       | `"This cannot be undone."`                                                                               |
  | `sorted`                                  | `(label, direction) => "Sorted by " + label + ", " + (direction === "asc" ? "ascending" : "descending")` |
  | `unsorted`                                | `"Sorting removed"`                                                                                      |
  | `rowCount`                                | `(count) => count === 1 ? "1 row" : count + " rows"`                                                     |
  | `rowSummary`                              | `(from, to, total) => from + "–" + to + " of " + total`                                                  |
  | `selectRow`, `selectAll`, `selectedCount` | Tier 1.x.                                                                                                |

- **Icons**: from core's set, `chevronRight`, `plus`, `check`, `close`.
  Added by this package: `sortAscending` and `sortDescending` (arrows up
  and down), `edit` (a pencil), `delete` (a bin), `reset` (a
  counter-clockwise arrow).

## Usage sketches

```svelte
<!-- A read-only table of rows held in the browser -->
<Table rows={suppliers} aria-label="Suppliers">
  <Column field="name" label="Name" sortable rowHeader />
  <Column field="city" label="City" sortable />
  <Column field="orders" label="Orders" align="end" sortable />
</Table>
```

```svelte
<!-- Editable: plain functions that call the API -->
<Table
  rows={products}
  oncreate={async (values) => {
    await api.createProduct(values);
    await reload();
  }}
  onupdate={async (values, { row }) => {
    await api.updateProduct(row.id, values);
    await reload();
  }}
  ondelete={async (row) => {
    await api.deleteProduct(row.id);
    await reload();
  }}
  aria-labelledby="products-heading"
>
  <Column field="name" label="Name" required rowHeader>
    {#snippet editor({ wire })}
      <TextInput {...wire.field()} />
    {/snippet}
  </Column>

  <Column field="price" label="Price" align="end" format={formatPrice} required>
    {#snippet editor({ wire })}
      <NumberInput {...wire.number()} min={0} />
    {/snippet}
  </Column>
</Table>
```

```svelte
<!-- Editable in a SvelteKit app: the page supplies a remote form per session -->
<script lang="ts">
  import { remoteForm } from "@privaty/ui-forms/sveltekit";
</script>

<Table
  rows={products}
  editorForm={(row) => (row ? remoteForm(updateProduct.for(row.id)) : remoteForm(createProduct))}
  aria-label="Products"
>
  …
</Table>
```

```svelte
<!-- Sorted and paged by the API: the page holds the state -->
<script lang="ts">
  let sort = $state<readonly TableSortTerm[]>([]);
  let page = $state(1);
  let pageSize = $state(25);
</script>

<Table
  rows={result.rows}
  total={result.total}
  processing="external"
  paginated
  bind:sort
  bind:page
  bind:pageSize
  {loading}
  density="compact"
  aria-label="Products"
>
  <Column field="name" label="Name" sortable />
  <Column
    field="supplier"
    label="Supplier"
    sortField="supplierName"
    accessor={(p: Product) => p.supplier.name}
    sortable
  />
</Table>
```

```svelte
<!-- Filtered, sorted and paged through a query state: one spread -->
<FilterBar queryState={list} />

<Table rows={result.rows} {...list.table({ total: result.total, loading })} aria-label="Products">
  <Column field="name" label="Name" sortable />
  <Column field="price" label="Price" align="end" sortable />
</Table>
```

`list` is a query state from
[`@privaty/ui-query`](../../query-ui/state.md). The table does not import
it; the spread is ordinary props.

## Decisions

- **Rest props go to the `<table>`**, which is where `aria-labelledby`
  and the like belong; `class` goes to the root that frames it.
- **Neutral state, no query.** Order and page are the bindable props
  `sort`, `page` and `pageSize`; filtering is not the table's concern at
  all (decided 2026-12-01;
  [D28](../../README.md#decisions-so-far)). The reasoning is in the
  [data model](../data.md#decisions).
- **Saving is plain functions, or a form the page supplies.** See
  [row editing](../editing.md#decisions).
- **A table, not a grid.** See [Accessibility](#accessibility). v0 was
  also a plain table; this records why it stays one.
- **Horizontal scrolling on small screens.** A stacked card per row needs
  a second rendering of every column, loses comparison across rows, and
  cannot host the editor row. Releasing pins when space is short keeps
  the scrolling table usable on a phone.
- **`density` only sets the attribute.** v0's table provided a density
  context of its own for the controls inside it. The attribute scope does
  that for everything, with no script.
- **`classes` replaces eight class props.**
- **`data-column`, not `data-field`, on a column's cells.** Core puts
  `data-field` on the root of every form field. An editor cell contains
  one, so the same attribute on the cell would make `[data-field]` match
  both the cell and the field inside it.
- **`detail`, not `expanded`, for the snippet**, because `expanded` is
  the bindable list of open rows in the shared vocabulary.
- **`expanded` is bindable.** v0 kept the open rows privately, so a page
  could not open a row or remember which were open.
- **No `label` prop.** In the shared vocabulary `label` is the visible
  name of a control. A table is named like core's surfaces: by a visible
  heading through `aria-labelledby`, or by `aria-label`.
- **`selectionMode`,** the shared name for how a collection selects
  ([conventions §3](../../conventions.md#value-and-state)), as on core's
  `Tree`.
- **No live region of its own.** Sort, row-count and selection messages
  go through core's announcer.
- **In a compact container the actions column is released, except in the
  editor row.** See [Small screens](#small-screens). The rule is decided
  by container queries, so it needs no script and no measuring.
- **Clipped cells are tab stops.** Core's `Truncate` makes clipped text
  reachable by keyboard; hiding it from keyboard users to save tab stops
  would be the wrong default, so the opt-out is per column.
- **Row headers are opt-in per column.** The table cannot guess which
  column identifies a row.
- **Core's `Truncate` instead of a `title` on every cell.** v0 gave every
  cell a native tooltip with its text, clipped or not. Native tooltips
  are unreachable by keyboard and touch and repeat what is already
  visible.
- **No custom scrollbars.** v0 styled its own where classic scrollbars
  render. That is the theme's and `ScrollArea`'s job now. The scrolling
  region is core's `ScrollArea`, which is in core 1.0.
- **Selection is specified but later.** v0 has none; reserving the names
  now avoids a second naming pass.
- Carried over from v0: rows keep their natural height in a tall
  container (stretching rows to fill was tried and looked wrong); pinned
  offsets come from measured widths, with declared widths only until
  measuring is possible; spanning content sticks to the visible width.

- **Found while building phase 1** (2026-12-06):
  - **A `Column` renders a marker and nothing else.** The table renders
    its children first, in a hidden box, so every column has said what it
    is before the header is drawn, on a server too. Where a column stands
    is read from where its marker stands, which is what puts a column that
    is added later in its place.
  - **The summary rests at the bottom edge without script.** A table with
    a summary is as tall as its scrolling region, the cells of its rows
    have a height, and one row without one, empty and hidden from
    assistive technology, takes what is left. v0 measured a spacer.
  - **The visible width is measured.** What spans the table (the empty
    state, later the detail) is as wide as the scrolling region is inside
    its scrollbar, written as a custom property on that region. Until it
    is measured, on a server too, the width is `100cqw`, which Chromium
    counts with a classic scrollbar in it.
  - **Focus is scrolled clear of the sticky parts twice over.** The
    scrolling region has scroll padding as large as the header, the
    summary and the pinned columns, which is all Chromium and Firefox
    need. WebKit scrolls for a focus without it, so the table also moves
    what took the focus, when it stands behind one of them.
  - **A row's state is a tint over the fill of its cells.** Cells are
    opaque because pinned ones have to be, so hover is painted as a
    background image over the cell's own fill. A project's
    `--ui-table-row-hover-surface` replaces the fill.
  - **The line between rows is above a row**, so the first row has none
    against the header, which has its own, and the last has none against
    the frame.
  - **The scrolling region has the table's name, and the overlay has it
    while it loads.** A scrolling region is a tab stop where nothing in
    it is one, and in Firefox always, and a tab stop needs a name. Focus
    waits on the overlay while rows load. At other times the overlay is
    no group, so the name is said by two things and not by three.
  - **The label of a group is a part of its own**, `table.group-label`:
    the header cell spans its columns and scrolls with them, and the
    label in it is what stays in view, clear of the columns pinned to the
    start.
  - **`data-pin-lead` and `data-clip` are new.** The first says which
    pinned column a narrow container keeps, so the rule stays one of
    styles. The second marks a cell of a column with a `width`, which
    clips what a `cell` snippet draws past its edge.
  - **Every column with a `width`, in a container wider than all of
    them.** The two layout rules cannot both hold there. The table fills
    its container, and the columns are wider than they say.
  - **A row without a key, or with one another row has, stays in the
    table.** It is told apart by its place for as long as the rows are
    as they are, and the warning says which of the two it was.
  - **`initialColumn` lets go at the first thing the user does to the
    scrolling region**: a wheel, a touch, a press or a key. Until then it
    is applied again when the first rows of a rows source come and when
    the fonts have loaded, since both move the columns.
  - **Under a finger** (2026-12-06, Safari on iOS 26.5 in the simulator, on
    the playground's `/table`). A finger dragged sideways on the table
    scrolls its columns and one dragged up its rows, inside the table, and
    the page stays where it is. The header and the summary stay at their
    edges. Of two columns pinned at the start the first stays and the
    second gives way, as a container that narrow asks, and the table
    starts at its `initialColumn`. The check is `src/ios/table.ts` of
    `apps/checks`.
  - **Heard with the screen readers** (2026-12-06, on the playground's
    `/table`). NVDA, with Chromium and with Firefox, says on its way into
    a cell the scrolling region as a grouping with the table's name, the
    table with its name and its count of rows and columns, then the row
    header, the row, the column header and the column before the cell. A
    link in a row header is said with its row, and a clipped cell is read
    whole, once. VoiceOver with WebKit says the cell, the table's name and
    its count, and calls a clipped cell that has the focus a group. A
    scrolling region that is a tab stop is "Budget by month, group" to it.
    In Firefox the region is a tab stop of the browser's own whatever it
    holds, and NVDA reads the whole table as the focus lands there. That
    is left so: the
    [scroll area](../../core/components/scroll-area.md#decisions) says why.

- **Found while building phase 2** (2026-12-07):
  - **The sort control fills its header.** The header gives up its own
    room (`data-sort` on it), and the control takes it: the whole cell is
    what is pressed, the focus ring runs inside the cell's edge, and
    under a coarse pointer the control is as tall as the hit target, so
    the header row is. A hit area laid over the cell would need the cell
    to be positioned, and a pinned header that a narrow container
    releases is not.
  - **The `sort` part is a `<span>` in the header of a column that is
    sorted and is no control**: an order set from outside shows its
    direction there, with the same icon.
  - **An unsorted sortable header shows the ascending icon, dimmed**,
    under the pointer and with the focus: what a press would give.
  - **`aria-rowcount` and `aria-rowindex` count every row a browser
    counts**: the rows of the head first, and the summary row last. They
    are there where the table shows a pagination, so with a total.
  - **The pagination stands at the end of its bar**, after the row
    summary, and wraps under it where the bar is narrow.
  - **Under a finger** (2026-12-07, Safari on iOS 26.5 in the simulator):
    the header of a sortable column is 44 points tall, and a tap on it
    sorts the rows. The bar under the table wraps there: the row summary,
    the page size, then the pages.

- **Found while building phase 3** (2026-12-07):
  - **The two columns a table adds are marked `data-side`.** They stand
    outside the pinned columns and are released by a rule of their own:
    the toggles never, the actions in a narrow container. With `data-pin`
    the classes that release a data column would have taken the toggles of
    the group row and the summary row with them. Each draws the boundary
    line only where no column is pinned beside it.
  - **The room of a toggle is a custom property on the table element**
    (`--ui-table-toggle-room`): the control height, and the hit target
    under a coarse pointer. A pinned column stands clear of it by that
    property, so on a server and at first paint too. It is the
    component's own and no token.
  - **The actions column fits its content.** Without `actionsWidth` a
    column pinned to the end stands at the edge until the actions have
    been measured, a frame after the table is in the page; with it, from
    the first paint.
  - **A row without a key of its own has no toggle**, since nothing could
    hold it open; its cell is there. `key` of the `actions` snippet is
    `undefined` for such a row.
  - **A toggle is described by its row's header cell**, as an action is.
    "Details" alone says nothing of which row.
  - **The ids** of a detail row and of a row's header cell are made of the
    table's id and the row's key.
  - **A detail row has the `aria-rowindex` of its row.**
  - **The detail has no padding of its own.** What is in it decides. Its
    box is as wide as what is seen of the table, by the measured width and
    by the container unit until that is there, and scrolls inside itself.
  - **Under a coarse pointer** a toggle is 44 by 44 px and a row with
    actions is 44 px tall.
  - **Where the focus goes.** A detail that is closed with the focus in it
    hands it to its toggle. A row that leaves with the focus in it, and a
    question about a row that is gone when it is answered, hand it to the
    scrolling region. The region takes it with a tab index it has for
    that moment alone, which the table passes to it as a prop: an
    attribute set from outside is gone as soon as the region's component
    writes its attributes again.
  - **A focus on what stays in view sideways leaves the table where it
    stands**: a toggle, an action, anything in a pinned cell, a control in
    a detail or in the empty state. Chromium and WebKit scroll for such a
    focus as if the cell did not stick, and for a box under the scroll
    padding, so the table went back to its start with every `Tab`. The
    table takes that scroll back before it is drawn. Phase 1 had the same
    fault for a pinned cell.
  - **A column the table is scrolled to stands clear of the toggles**
    (`initialColumn`, `scrollToColumn`).
  - **Under a finger** (2026-12-07, Safari on iOS 26.5 in the simulator):
    a toggle is 44 by 44 points, and a tap on it opens the detail, which
    is as wide as what is seen of the table and stays while the columns
    are dragged under it. A row with actions is 44 points tall. A tap on
    Delete asks first; Cancel deletes nothing and the action has the focus
    back, which holds the rule for Safari above; after a confirmed delete
    the focus is on the scrolling region and not on the page.
  - **What the screen readers say** (2026-12-07, on the playground's
    `/table`). All three say a toggle as "Details", a button, collapsed,
    with the name of its row, and "expanded" once it is pressed; `Tab`
    then goes into the detail and `Shift+Tab` back to the toggle. Delete
    is "Delete", a button, with the name of its row. The question is
    read as a dialog with its title and its description, with the focus
    on Cancel, and VoiceOver calls it a web alert dialog. After `Escape`
    the focus is on the row's Delete again, and none of them says
    "blank".

- **Found while building phase 4** (2026-12-07):
  - **The scroller holds its height while rows are replaced.** WebKit
    works out a query container while rows that have just come are not
    laid out yet, whenever something else in the page changed in the same
    moment: an announcement is enough, or a line the page writes beside
    the table. The scroller held nothing for that moment, and stood at its
    top ever after: a sort, a page turn or a reload took a table in
    Safari back to its first row. A pseudo-element of the scroller is as
    tall as the table was when it was last measured
    (`--ui-table-held-height`), is not seen and takes no room; the
    scroller is positioned for it. A height on the table itself does not
    hold. Any query container around a table has the same effect, a
    project's own included, so taking the container off the scroller
    would not have been enough.
  - **What editing adds to the parts**: `table.header-label`, the
    attributes `data-editor`, `data-flush` and `data-adds`, the token
    `--ui-table-editor-min-width`, and the names of the actions in
    `data-action`. Why each is there is in
    [row editing](../editing.md#decisions).
  - **The component is three files**: `table.svelte` takes the props,
    `table-grid.svelte` draws the scroller and the table in it, and
    `table-pages.svelte` the bar under it. The lint's 300 lines asked for
    it.

## Acceptance checklist

- [x] Renders a native table with `scope` on every header cell; group
      headers span their columns; a `rowHeader` column renders row
      header cells.
- [x] `aria-label` or `aria-labelledby` names the table; a table with
      neither warns in development.
- [x] The root fills a container with a height, also as a flex child, and
      scrolls inside; without a height it grows with its rows.
- [x] Header and summary stay in view while scrolling down; pinned
      columns, the toggle column and the actions column stay in view
      while scrolling sideways, with the boundary line.
      _The toggles and the actions draw the line where no column is pinned
      beside them._
      _Under a finger on iOS as well, in the simulator._
- [x] Rows do not stretch when they do not fill the height; the summary
      row rests at the bottom edge.
- [x] A cell in a column with a `width` clips and offers its full text
      only when clipped.
- [x] `density` sets `data-ui-density` on the root; rows and controls
      inside follow; without it the surrounding density applies.
- [x] `detail` adds the toggle column; `expanded` binds two ways;
      `onexpandedchange` fires for presses only; several rows can be
      open; the detail stays within the visible width.
- [x] The actions column appears when rows are creatable, editable or
      deletable, or for `actions`; the `actions` snippet can place
      `defaults`.
      _Phase 3: for `ondelete` and for `actions`. Rows that can be created
      and edited come with phase 4._
      _Phase 4: Add in the header where rows can be created and Edit in each row where they can be edited, in a server's markup too._
- [x] `initialColumn` is applied once and yields to user scrolling;
      scroll position survives reloads, sorting, paging and editing.
      _Phase 1: applied once, again for the first rows, and never after the
      user has moved the table. Phase 2: sorting and paging remount nothing,
      with no test of the scroll position. Editing comes later._
      _Phase 4: a sort, a page turn, other rows in the place of the ones there were, and an editor that opens on a control in view and closes all leave the table where it stands, in the three browsers. WebKit lost the place down the rows before this phase._
- [x] In a container narrower than the compact width, pins follow the
      table under [Small screens](#small-screens), with and without an
      open editor, at first paint and with scripting disabled.
      _Phase 1: without an editor, at first paint and with scripting off, in
      the three browsers against the playground._
      _On iOS in the simulator the first pinned column stays and the second
      gives way._
      _Phase 3: the toggles stay and the actions scroll with the rest, in
      the rows over and under the body too._
      _Phase 4: with an open editor no column stays at the start and the editor's own actions stay at the end, in the three browsers, and in a server's markup with scripting off against the playground._
- [x] Every interactive element is reachable with `Tab` in reading order,
      and is scrolled clear of sticky parts when focused.
      _Phase 1: what takes the focus is scrolled clear of the header, the
      summary and the pinned columns. Phase 2: the sortable headers and the
      pagination. Phase 3: the toggles and the actions, and a focus on what
      stays in view sideways leaves the table where it stands. The editors
      come with phase 4._
      _Phase 4: the controls of an editor in the order of its columns, then its actions; a control that takes the focus is scrolled clear of the actions that stay._
- [x] A clipped cell is a tab stop while clipped and shows its full text
      on focus; a cell that fits is not; `clippedFocusable={false}` on its
      column removes the stop.
- [x] The table renders no live region; its messages are heard through
      core's announcer.
- [x] The row summary appears in the pagination bar when the total is
      known.
- [x] `aria-sort`, `aria-expanded`, `aria-controls`, `aria-describedby`
      on row actions, and `aria-rowcount` with `aria-rowindex` on paged
      tables are present as specified.
      _The Edit action of phase 4 is drawn by the part that draws Delete._
- [x] Closing a detail that holds focus moves focus to its toggle.
- [x] Every string comes from `labels.table`; every icon from config.
      _Phase 2: for the parts that are built._
      _Phase 4: the actions that editing adds, by a config of the test's own._
- [x] `class`, `classes`, rest props and `ref` land where specified.
      _Phase 1: for the parts that are built._
      _Phase 4: the row and the cells of an editor, its actions, the label of a required header and the message row._
- [x] Server-renders every column, the rows, an open editor and open
      details; hydrates without warnings; no layout depends on script for
      first paint.
      _Phase 1: the columns, the rows, the group row and the summary; no
      warning as the playground's page hydrates; the layout holds with
      scripting off. Phase 3: open details, the toggles and the actions.
      Editors come with phase 4._
      _Phase 4: an open editor and the row for a new one, with their controls; the playground's page hydrates with one open and says nothing._
- [x] The checklists of the [data model](../data.md) and
      [row editing](../editing.md) pass against this component.
      _But for an editor that awaits, which is not part of 1.0._
- [x] Spreading the table props of a
      [query state](../../query-ui/state.md#driving-a-table) drives order,
      page, total and loading with no other wiring, and this package
      imports nothing from that one or from `@privaty/query`.
      _Held by the browser tests of `@privaty/ui-query`, which drive a real table; the lint refuses the imports. Loading is looked at in the playground, on `/query`._
- [ ] Tier 1.x: selection behaves as specified, including the mixed
      header checkbox and rows on other pages.

## Open questions

| #    | Question                                                                                                                                                         | Leaning                                                                                                                            |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| TA20 | Is the fixed rule for a narrow container (one pinned data column, the actions column released) right, or should pins be released by measured share of the width? | The fixed rule. Core's container-query variants of the compact breakpoint decide it in CSS at first paint; a measured rule cannot. |
| TA21 | Should rows be clickable as a whole (`onrowclick`, a row link)?                                                                                                  | Not in 1.0; v0 has none. A link in the row header cell is the accessible way to make a row lead somewhere.                         |
| TA22 | Should the detail of a row stay mounted while closed, to keep its state?                                                                                         | No. Closed details are not rendered; a detail that must keep state holds it outside.                                               |
