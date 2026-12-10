# @privaty/ui-tables

Data tables: columns declared in markup, sorting, paging, rows that open
and rows that are created, edited and deleted in place. A table is built
from the components of `@privaty/ui` and the controller of
`@privaty/ui-forms`, and adds nothing one of those already has.

```bash
pnpm add @privaty/ui @privaty/ui-forms @privaty/ui-tables
```

> 1.0 is in alpha: install with the `next` tag. `@privaty/ui` and
> `@privaty/ui-forms` are peer dependencies at the same version.

Import the package's stylesheet once, after core's:

```css
@import "tailwindcss";
@import "@privaty/ui/theme.css";
@import "@privaty/ui-forms/theme.css";
@import "@privaty/ui-tables/theme.css";
```

## A table

```svelte
<script lang="ts">
  import { Badge } from "@privaty/ui";
  import { Column, Table } from "@privaty/ui-tables";
  import { suppliers, type Supplier } from "./suppliers.js";

  const asMoney = (value: unknown): string => `${String(value)} kr.`;
</script>

<div class="h-96">
  <Table rows={suppliers} paginated aria-label="Suppliers">
    <Column field="name" label="Name" rowHeader sortable />
    <Column field="city" label="City" sortable />
    <Column field="status" label="Status">
      {#snippet cell({ row }: { row: Supplier })}
        <Badge tone={row.status === "active" ? "positive" : "neutral"}>{row.status}</Badge>
      {/snippet}
    </Column>
    <Column field="revenue" label="Revenue" align="end" format={asMoney} sortable />
  </Table>
</div>
```

- A `Column` is one column: `field` names it and reads the row, `label` is
  its header, `format` writes its text and a `cell` snippet draws something
  else. `accessor` reads a value that is no plain member of the row.
- `rows` is an array, or a rows source: any object with a reactive
  `current` and `loading`, which is what a project builds around its API
  client.
- A row is known by its `id`, or by `rowKey`.
- In a container with a height the table fills it and scrolls its rows
  under a header that stays. Without one it is as tall as its rows and the
  page scrolls.
- A table stays a table on a narrow screen: it scrolls sideways, and keeps
  its first pinned column in view.

## What a table does

| Feature          | How                                                                                                                                      |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Layout           | `width`, `align` and `pin` (`start`, `end`) on a column, `group` for a header over several columns, a `summary` snippet for a totals row |
| Clipped text     | A column with a width clips what is longer and shows the full text in a tooltip                                                          |
| Sorting          | `sortable` on a column; `sort` on the table is bindable. A header orders ascending, then descending, then not at all                     |
| Paging           | `paginated`, with `page`, `pageSize` and `pageSizeOptions`, under core's `Pagination`                                                    |
| Loading          | `loading` veils the rows that are there; an empty table says so, and differently when a filter is on (`filtered`)                        |
| Rows that open   | A `detail` snippet gives every row a toggle and a panel under it; `expanded` is bindable                                                 |
| Row actions      | An `actions` snippet, and `ondelete` for a Delete action that asks first through core's `ConfirmDialog`                                  |
| Editing in place | `oncreate` and `onupdate`, with an `editor` snippet on each column that can be edited                                                    |
| Density          | Core's density scope, or `density` on the table                                                                                          |

### Rows from an API

By default the table sorts and pages the rows it is given
(`processing="internal"`). Under `processing="external"` it shows the rows
as they are and only reports what was asked for: the page fetches the rows
of that order and page, and says how many there are in all.

```svelte
<Table
  rows={answer.rows}
  processing="external"
  total={answer.total}
  loading={fetching}
  paginated
  bind:sort
  bind:page
  bind:pageSize
  aria-label="Suppliers"
>
  <Column field="name" label="Name" rowHeader sortable />
  <Column field="city" label="City" sortable />
</Table>
```

A table knows nothing about filters. A filter bar, a search and a view that
is kept in the address bar are `@privaty/ui-query`, which hands a table
its props.

### Editing rows

One editor is open at a time, in the place of its row, or above the first
row for a new one. A column says what its editor is, and the table wires
it to a form of its own:

```svelte
<script lang="ts">
  import { NumberInput, TextInput } from "@privaty/ui";
  import { Column, Table, type TableEditorValues } from "@privaty/ui-tables";
  import { api, type Supplier } from "./suppliers.js";

  let rows = $state<Supplier[]>([]);

  async function create(values: TableEditorValues): Promise<void> {
    rows = [...rows, await api.create(values)];
  }
</script>

<Table
  {rows}
  oncreate={create}
  onupdate={async (values, { row }) => {
    const saved = await api.update(row.id, values);
    rows = rows.map((held) => (held.id === row.id ? saved : held));
  }}
  ondelete={async (row) => {
    await api.remove(row.id);
    rows = rows.filter((held) => held.id !== row.id);
  }}
  aria-label="Suppliers"
>
  <Column field="name" label="Name" rowHeader required createValue="">
    {#snippet editor({ wire })}<TextInput {...wire.field()} />{/snippet}
  </Column>
  <Column field="orders" label="Orders" align="end" createValue={0}>
    {#snippet editor({ wire })}<NumberInput {...wire.number()} />{/snippet}
  </Column>
</Table>
```

- The handlers are plain async functions. The editor is busy until the
  promise settles, and stays open with the error where it rejects. The
  table changes no rows itself: a row is added, changed or gone when
  `rows` says so.
- `editorSchema` gives the editor rules in the browser, as a Standard
  Schema. `editorForm` hands the table a form the page made, a SvelteKit
  remote form among them.
- `editing` is bindable: `null`, `{ mode: "create" }` or
  `{ mode: "edit", key }`. A page can keep it in its address.
- Delete asks for confirmation by default. `confirmDelete` changes the
  question, down to a phrase that has to be typed.

## The controller

`TableController` holds a table's order, page and open editor outside the
table, for a toolbar or a page that drives it:

```ts
import { TableController } from "@privaty/ui-tables";

const controller = new TableController({ pageSize: 25 });

controller.startCreate();
controller.scrollToColumn("revenue");
```

Pass it as `controller` to the `Table`.

## Entry points

| Entry                          | Holds                                           |
| ------------------------------ | ----------------------------------------------- |
| `@privaty/ui-tables`           | `Table`, `Column`, `TableController`, the types |
| `@privaty/ui-tables/testing`   | `fakeRowsSource`, a rows source a test drives   |
| `@privaty/ui-tables/theme.css` | The package's stylesheet                        |

The labels of the table are `labels.table` of core's config, its icons are
in `icons`, and its look is `recipes.table`.

Not in the package: filtering inside the table, columns the user resizes,
reorders or hides, virtualized rows, cell selection, grouping and export.
The specification is in [`specs/tables`](../../specs/tables).

## License

Apache-2.0
