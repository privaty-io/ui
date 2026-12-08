# Column

Status: Built (2026-12-07) · Tier 1.0 · Phase 1 (display), Phase 2 (sorting),
Phase 4 (editing) · v0: `Column`, reworked

## Purpose

Declares one column of a [`Table`](./table.md): what it is called, which
value of a row it shows, how that value is displayed, sorted and edited.
It is written as a child of the table and renders nothing itself; the
table renders the column's header, cells and summary from the
declaration.

Columns are children, not an array of objects, because a column mostly
consists of snippets (how a cell looks, which control edits it), and the
consumer authors that structure
([D2](../../README.md#decisions-so-far)).

Use something else when:

| Need                            | Use                                    |
| ------------------------------- | -------------------------------------- |
| Buttons at the end of each row  | The table's `actions` snippet          |
| Content under a row             | The table's `detail` snippet           |
| A checkbox per row to select it | The table's `selectionMode` (tier 1.x) |

## Anatomy

A `Column` has no element of its own. What the table renders for it:

| Part         | `data-ui`       | Element | Notes                                             |
| ------------ | --------------- | ------- | ------------------------------------------------- |
| Header       | `table.header`  | `<th>`  | The label, and the sort control.                  |
| Cell         | `table.cell`    | `<td>`  | One per row. `<th scope="row">` with `rowHeader`. |
| Summary cell | `table.summary` | `<td>`  | When the table has a summary row.                 |

Each of them carries `data-column` with the column's `field`.

## API

### Types

```ts
/** Folds a column's editor into one array field of the form. */
interface ColumnEditorGroup {
  /** The array field's path in the form (`"months"`). */
  field: string;
  /** This column's entry key, saved with its value. */
  key: string | number;
  /** Name of the entry's key member. Default `"key"`. */
  keyName?: string;
  /** Name of the entry's value member. Default `"value"`. */
  valueName?: string;
}
```

`ColumnEditorArgs` and `ColumnWiring` are in
[row editing](../editing.md#types).

The component is generic over `Row`. See
[The row type](#the-row-type).

### Props

No rest props: there is no element to receive them.

**Identity and display**

| Prop               | Type                                   | Default               | Notes                                                                                                                                                             |
| ------------------ | -------------------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `field`            | `string`                               | required              | Identifies the column within its table, and names the row property it shows unless `accessor` says otherwise. Unique per table.                                   |
| `label`            | `string`                               | required              | The header text, and the name of the column's editor control.                                                                                                     |
| `accessor`         | `(row: Row) => unknown`                | `(row) => row[field]` | The column's value for a row. Serves display, sorting and editing.                                                                                                |
| `format`           | `(value: unknown, row: Row) => string` | —                     | Turns the value into the cell's text.                                                                                                                             |
| `align`            | `Alignment`                            | `"start"`             | `"end"` for numbers. Applies to header, cells and summary.                                                                                                        |
| `width`            | `string`                               | —                     | A CSS length. Fixes the column's width; its text is then clipped when too long.                                                                                   |
| `pin`              | `Alignment`                            | —                     | Keeps the column at that edge under horizontal scroll. See [Pinning](#pinning).                                                                                   |
| `group`            | `string`                               | —                     | Group header text. See [Groups](#groups).                                                                                                                         |
| `rowHeader`        | `boolean`                              | `false`               | This column identifies the row: its cells are row headers.                                                                                                        |
| `clippedFocusable` | `boolean`                              | `true`                | A cell whose text is clipped is a tab stop, so the full text can be read with the keyboard. Needs `width`. See [The value and the cell](#the-value-and-the-cell). |
| `classes`          | parts: `header`, `cell`, `summary`     | —                     | Added to this column's parts, after the table's own `classes`.                                                                                                    |

**Sorting** — behavior in the [data model](../data.md#sorting).

| Prop        | Type                         | Default | Notes                                                                                                                                         |
| ----------- | ---------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `sortable`  | `boolean`                    | `false` | The header becomes a sort control.                                                                                                            |
| `sortField` | `string`                     | `field` | The field name written into the table's `sort`, where the rows are ordered under another name than `field` (a joined value the API sorts by). |
| `compare`   | `(a: Row, b: Row) => number` | —       | Ascending order of two rows. Used when the table sorts itself (internal processing).                                                          |

**Editing** — behavior in [row editing](../editing.md).

| Prop           | Type                    | Default    | Notes                                                                                                                                  |
| -------------- | ----------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `required`     | `boolean`               | `false`    | The editor control is required, and the column is marked as required.                                                                  |
| `createValue`  | `unknown`               | —          | What the column's field starts as in the create editor.                                                                                |
| `editValue`    | `(row: Row) => unknown` | `accessor` | What the column's field starts as in an edit editor, when the control needs another form of the value than the cell shows.             |
| `editField`    | `string`                | `field`    | The form path the column's editor is wired to.                                                                                         |
| `editEndField` | `string`                | —          | Makes the column a range column: the form path of the range's end, with `editField` as its start. See [Range editors](#range-editors). |
| `editorGroup`  | `ColumnEditorGroup`     | —          | See [Grouped editors](#grouped-editors).                                                                                               |

### Snippets

| Snippet   | Arguments                | Notes                                                                                                                                                               |
| --------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cell`    | `({ row, value, text })` | Replaces the cell's content. `value` is the accessor's result, `text` what would have been shown.                                                                   |
| `editor`  | `ColumnEditorArgs<Row>`  | Its presence makes the column editable. Renders the control for the column's field.                                                                                 |
| `summary` | `({ rows, allRows })`    | The column's cell in the summary row. `rows` are the rows shown; `allRows` every row the table holds, before paging (the same as `rows` under external processing). |

```svelte
<!-- inline -->
<Column field="status" label="Status">
  {#snippet cell({ value })}
    <Badge tone={toneOf(value)}>{value}</Badge>
  {/snippet}
</Column>

<!-- as an attribute -->
{#snippet statusCell({ value })}
  <Badge tone={toneOf(value)}>{value}</Badge>
{/snippet}

<Column field="status" label="Status" cell={statusCell} />
```

The common case, formatted text, needs no snippet: use `format`.

### Callbacks

None.

### Exported methods

None.

## Behavior

### Declaring

- A column registers with the table around it while it is being created,
  not after mounting. That is what lets the table render all of its
  columns on the server.
- **Columns appear in the order they are written.** A column that is
  added later (inside an `{#if}` or an `{#each}`) takes its place in
  markup order, not at the end.
- **Props are reactive.** Changing a `label`, a `width` or a `pin` updates
  the table. v0 read a column's props once.
- Removing a column removes it from the table. If it was the sorted
  column, the table's `sort` is left as it is.
- Development warnings: a `Column` outside a `Table` (it renders
  nothing); two columns with the same `field` (the second is ignored).

### The row type

A column cannot learn the row type from its table, because the two are
separate components. It is inferred from the first function prop whose
parameter is annotated:

```svelte
<Column field="supplier" label="Supplier" accessor={(product: Product) => product.supplier.name} />
```

A column with only `field` needs no type at all. In snippets, annotate the
argument where the row's type matters:
`{#snippet cell({ row }: { row: Product })}`.

### The value and the cell

- The **value** is `accessor(row)`, by default the row's property named
  by `field`.
- The **text** is `format(value, row)`. Without `format`: nothing for
  `null` and `undefined`, otherwise the value as a string. Numbers are
  not formatted on their own, so a year or an id never gains separators;
  pass `format` to localize.
- The cell shows the text, or the `cell` snippet.
- With a `width`, text is clipped by core's
  [`Truncate`](../../core/components/truncate.md). A `cell` snippet is
  clipped at the cell's edge and decides for itself whether to use
  `Truncate`.
- A clipped cell is a tab stop for as long as it is clipped, and focusing
  it shows the full text, as `Truncate` specifies. A cell that fits is not
  a tab stop. `clippedFocusable={false}` passes `focusable={false}` to the
  column's `Truncate`: the full text is then offered on hover only. Use
  it for a column whose text can also be read elsewhere in the row (in
  the row's detail, or behind a link in the same cell), not to save tab
  stops in general.
- The header's label is clipped the same way when the column has a
  `width`.

### Groups

- Columns next to each other with the same `group` share one header cell
  above them, in a second header row (a year above its months).
- While a group's columns scroll sideways, its label stays visible at the
  start of the scrolling part for as long as any of its columns is in
  view.
- A pinned column leaves its group: it has moved to an edge, and a group
  header cannot be half pinned. Its place in the group row is an empty
  cell.

### Pinning

- `pin="start"` or `pin="end"` moves the column to that edge of the
  table, in the markup as well as on screen, and keeps it there while the
  other columns scroll.
- Several columns pinned to the same edge keep their written order.
- A pinned column needs a `width`. Offsets are computed from declared
  widths until the browser has measured the real ones, so without a
  `width` the first paint would misplace it. Development warning.
- Pinned cells have an opaque surface and a line on the side facing the
  scrolling columns.
- In a narrow container pins are released: at most the first
  start-pinned column stays pinned, and none while an editor is open
  ([small screens](./table.md#small-screens)).

### Sorting

`sortable`, `sortField` and `compare` are specified with the
[data model](../data.md#sorting). In short: the header of a sortable
column cycles the order and writes it to the table's `sort`; `sortField`
names the field when it differs from `field`; `compare` is how the table
orders two rows when it sorts them itself.

### Editing

A column with an `editor` snippet is part of the table's create and edit
rows. The snippet renders one control and spreads `wire` onto it:

```svelte
<Column field="category" label="Category" required>
  {#snippet editor({ wire })}
    <Select {...wire.field()} options={categories} />
  {/snippet}
</Column>
```

- `wire` gives the control its field, its label, `required` and its form
  ([row editing](../editing.md#api)). Which method to call follows from
  what the field holds, exactly as in the forms
  [wiring](../../forms/wiring.md): `field`, `number`, `checked`, `list`,
  or `range` for a [range column](#range-editors).
- A checkbox or switch shows its label beside the box, which is how an
  inline control takes the table's default floating placement. Only when
  the table's editor labels are hidden does `wire.checked()` hide this
  one too
  ([labels and required columns](../editing.md#labels-and-required-columns)).
- The control's label is the column's `label`. How it shows is the
  table's `editorLabelPlacement`, by default floating: the name inside
  the control's box
  ([labels and required columns](../editing.md#labels-and-required-columns)).
- `required` makes the control required and marks the column: always in
  its header, and in the control itself as well while editor labels
  float. Whether an empty value is rejected is the schema's and the API's
  decision, as everywhere.
- The field starts from `createValue`, or from `editValue(row)`, else the
  accessor's value ([opening an editor](../editing.md#opening-an-editor)).
- A column without `editor` shows its normal cell in an edit row.

### Range editors

A column can edit a range held as two fields of the form (a period's first
and last day), with one control such as core's `DateRangePicker`.

- `editEndField` names the form path of the range's end; `editField`
  (default `field`) is its start. With both, `wire.range()` returns what
  the forms package's `form.range(editField, editEndField)` returns, plus
  the column's label and `required`.
- The column's value is then a range, `{ start, end }`: `createValue`,
  `editValue(row)` and, without them, the accessor must give one. The
  table seeds the two fields from its `start` and `end`.
- A handler receives the two fields by their paths, as any other two
  fields.
- `wire.range()` on a column without `editEndField`, or another `wire`
  method on a column with it, is a development warning.
- `editEndField` is ignored on a grouped column.

```svelte
<Column
  field="period"
  label="Period"
  accessor={(row: Contract) => ({ start: row.startsOn, end: row.endsOn })}
  editField="startsOn"
  editEndField="endsOn"
>
  {#snippet editor({ wire })}
    <DateRangePicker {...wire.range()} />
  {/snippet}
</Column>
```

### Grouped editors

Some tables edit a list through columns: a row per product and a column
per month, saved as one array. `editorGroup` folds a column's field into
an array field of the form.

- Columns that name the same `editorGroup.field` each contribute one
  entry to that array, in column order: `{ [keyName]: key, [valueName]:
  the edited value }`.
- The column's editor is wired to the entry's value member; `wire` and
  `name` refer to it. The entry's key member is a value of the session
  that the table sets and no control edits. So that it reaches a backend
  that sends only what is in the form's element (a SvelteKit remote form),
  the table renders a forms
  [`HiddenInput`](../../forms/components/hidden-input.md) for each key
  member, inside the session's form
  ([row editing](../editing.md#the-form-element)).
- Entries are numbered consecutively from 0 in column order, counting
  only columns that have an `editor`, so the saved array has no gaps.
- `editField` is ignored on a grouped column.

```svelte
{#each months as month (month.key)}
  <Column
    field={month.key}
    label={month.label}
    group={month.year}
    accessor={(row: Budget) => row.months[month.key]}
    editorGroup={{ field: "months", key: month.key }}
  >
    {#snippet editor({ wire })}
      <NumberInput {...wire.number()} />
    {/snippet}
  </Column>
{/each}
```

`onupdate` receives `months: [{ key: "2027-01", value: 1200 }, …]` among
its values.

The entry's value is wired by a path with an index segment
(`months.0.value`), which the forms [wiring](../../forms/wiring.md)
accepts as a field path.

### Summary

A column's `summary` snippet fills its cell in the table's summary row.
It receives rows, not a precomputed aggregate, so it can show a sum, a
count, a difference or a label. The summary row exists when at least one
column has a `summary`.

### Server rendering

Columns register during server rendering, in order
([`Table`](./table.md#server-rendering)).

## Keyboard

None of its own. A sortable column's header control is in the table's
[key table](./table.md#keyboard).

## Accessibility

- `label` is a string, because it is also the accessible name of the
  column's editor control and part of the sorting announcement.
- The header is a `<th scope="col">`; with `rowHeader`, the column's
  cells are `<th scope="row">`
  ([`Table`](./table.md#accessibility)).
- A `cell` snippet's content is the cell's content for assistive
  technology too. Icon-only content needs its own accessible text.
- Alignment is visual only and changes no semantics.

## Forms

Not a form control. A column's `editor` snippet contains one, wired to
the editor session's form ([row editing](../editing.md)).

## Styling hooks

- `classes.header`, `classes.cell`, `classes.summary` style this column's
  parts.
- Every part of the column has `data-column="<field>"`, and `data-align`,
  `data-pin` and `data-pin-edge` where they apply, so one column can be
  styled from outside:
  `[data-ui="table.cell"][data-column="price"]`. The attribute is not
  `data-field`, which marks the root of a form field in core
  ([`Table`](./table.md#decisions)).
- There is no recipe of its own; the parts are styled by
  [`recipes.table`](./table.md#styling-hooks).
- The width is applied as an inline style on the header and the cells.

## Configuration

- `defaults.Column` — default props (`align`, `sortable`).
- Labels: none.
- Icons: none of its own.

## Usage sketches

```svelte
<Column field="name" label="Name" sortable rowHeader />

<Column field="price" label="Price" align="end" width="8rem" format={(value) => formatPrice(value as number)} sortable />

<Column field="updatedAt" label="Updated" format={(value) => formatDate(value as string)} sortable />
```

```svelte
<!-- A joined value: shown from the row, sorted under the name the API knows -->
<Column
  field="supplier"
  label="Supplier"
  accessor={(product: Product) => product.supplier?.name}
  sortField="supplierName"
  sortable
/>
```

```svelte
<!-- A date column whose editor needs the ISO string, not the formatted text -->
<Column field="due" label="Due" format={(value) => formatDate(value as string)} required>
  {#snippet editor({ wire })}
    <DateInput {...wire.field()} />
  {/snippet}
</Column>
```

## Decisions

- **`field`, not `key`** (accepted 2026-12-01,
  [D23](../../README.md#decisions-so-far); was open question TA24). A column is a view of one field of the row. The
  word is the one the form wiring and the rows already use, and it gives
  the three defaults their meaning: the property shown, the field sorted
  by, the field edited. v0's `key`
  needed an accessor on every column.
- **`accessor`, not `value`** (accepted with it). In the shared
  vocabulary `value` on an item is its identity
  ([conventions §3](../../conventions.md#value-and-state)).
- **A default accessor.** Most columns show `row[field]`. It also means
  most columns need no row type.
- **`format` is a prop.** Formatting a value as text is the most common
  customization, and a snippet should not be the only way to do
  something common. It replaces v0's `tooltip` accessor, which existed to
  carry formatted text into a tooltip.
- **No automatic number formatting.** A table cannot tell a quantity from
  a year.
- **`pin` takes `start` and `end`,** the shared alignment words, not
  `left` and `right`.
- **`align` is new.** v0 aligned numbers through `cellClass` and a custom
  cell.
- **Reactive props.** v0 captured a column's props at creation and
  documented that changing them required recreating the column.
- **`editorGroup` is kept as v0 designed it.** The numbering of entries
  is easy to get wrong by hand, and the table knows the column order. For
  the same reason the table, not the page, renders the hidden inputs for
  the entries' keys: only the table knows which entry got which number.
- **A range column names its second path, `editEndField`.** The forms
  wiring treats a range as two paths and one control; a column that could
  only name one path could not host a `DateRangePicker`.
- **The editor snippet gets `wire`,** one object to spread, instead of
  v0's field object.
- **`label` is a string.** A header that needs more than text is rare,
  and the label has three uses that need text.
- **No per-column `class`.** There is no root element; `classes` names
  the parts.
- **`clippedFocusable` defaults to on.** Clipped text that a keyboard user
  cannot reach is lost to them. The opt-out exists for columns that
  repeat information, and is named after what it controls so that turning
  it off is a visible decision.

- **Found while building phase 1** (2026-12-06):
  - **What a `Column` renders** is a hidden marker in a hidden box of the
    table, which says where it is written
    ([`Table`](./table.md#decisions)). Outside a table it renders nothing.
  - **A value that is no text, number or nothing is shown as it says
    itself** (`String(value)`): a date as its date string, a boolean as
    `true`. A column that wants more has `format`.
  - **`width` holds when something else can give**: a column without one,
    or the table scrolling. See the table's
    [layout](./table.md#layout).
  - **The default of `align` comes from `defaults.Column`**, the only
    default prop a column has so far.

- **Found while building phase 4** (2026-12-07):
  - **`wire` has the types of the forms wiring**, and `wire.props` is
    `ColumnWiredProps`: the column's `label` and its `required`
    ([row editing](../editing.md#decisions)). A control takes the spread
    with no cast.
  - **The marker of a required column stands in a part of its own**,
    `table.header-label`, with the label. It is the table's part, styled
    through the table's `classes.headerLabel`.
  - **A column that comes while an editor is open has no control** until
    the editor is opened again. The form of an editor is made from the
    columns there are as it opens.

## Acceptance checklist

- [x] A column with only `field` and `label` shows `row[field]` under its
      label.
- [x] `accessor`, `format` and the `cell` snippet each change what a cell
      shows; the snippet receives `row`, `value` and `text`.
- [x] `null` and `undefined` show nothing; a number shows without
      separators unless formatted.
- [x] Columns render in markup order, including one that appears later
      in the middle.
- [x] Changing `label`, `width`, `pin`, `align` or `group` updates the
      table.
- [x] `width` fixes the width and clips text with `Truncate`; a clipped
      cell is a tab stop unless `clippedFocusable` is `false`.
- [x] `align` applies to header, cells and summary.
- [x] `pin` moves the column to its edge in markup and on screen; several
      pins keep their order; a pin without `width` warns.
- [x] Adjacent columns with one `group` share a spanning header; the
      group label stays visible while its columns scroll; a pinned
      column leaves its group.
- [x] `rowHeader` renders row header cells.
- [x] `sortable`, `sortField` and `compare` behave as the data model
      specifies.
- [x] `editor` makes the column editable; `wire` wires the control with
      label, `required` and form; `createValue` and `editValue` seed it.
      _Phase 4. What `wire` gives is made once for a column and says the column's label and `required` as they are now._
- [x] Grouped columns save one array with consecutive entries and
      their keys, with a `createForm` controller and with a remote form;
      the keys travel in hidden inputs the table renders.
      _Phase 4: with the page's functions and with the forms package's fake of a remote form in the tests, and with SvelteKit's own remote form in the playground._
- [x] A column with `editEndField` seeds two fields from a range value and
      `wire.range()` wires one range control to both; misuse warns.
      _Phase 4. `wire.range()` on a column without a second path warns, and so
      does another method on a column that has one._
- [x] `summary` receives `rows` and `allRows`; the summary row exists
      only when a column has one.
- [x] `classes` and the `data-column` attribute reach the column's parts;
      no cell carries `data-field`.
- [x] Development warnings: outside a table, duplicate `field`, `pin`
      without `width`.
- [x] Columns are present in server-rendered markup.

## Open questions

| #    | Question                                                                                                     | Leaning                                                                                                                                     |
| ---- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| TA23 | Should there be a way to type every column of a table at once, instead of annotating a parameter per column? | Not in 1.0. Most columns need no type now. If it hurts, a typed `Column` returned by a small helper can be added without changing this API. |
