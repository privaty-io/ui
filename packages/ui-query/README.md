# @privaty/ui-query

The user interface for filtering, searching, sorting and paging a list:
one state object per list view, a filter bar, and the pieces that connect
the state to a table, a pagination control, a search field and the address
bar.

It is built on two things and adds nothing either already has:
`@privaty/query`, the engine, for the query value, its validation and its
text form, and `@privaty/ui` for every control.

```bash
pnpm add @privaty/ui @privaty/query @privaty/ui-query valibot
```

> 1.0 is in alpha: install with the `next` tag. `@privaty/ui` and
> `@privaty/query` are peer dependencies at the same version, and the
> engine needs `valibot`.

Import the package's stylesheet once, after core's:

```css
@import "tailwindcss";
@import "@privaty/ui/theme.css";
@import "@privaty/ui-query/theme.css";
```

## A filter bar over a table

A definition says which fields of a list can be filtered and how. It is
written with the engine, in a file the browser and a TypeScript server can
share:

```ts
// orders.ts
import { defineQuery, field, numberOperators, scalar } from "@privaty/query";

export const orderQuery = defineQuery(
  {
    customer: field({ kind: "string" }),
    status: field({
      kind: "string",
      allowedValues: ["open", "shipped", "cancelled"],
      operators: scalar,
    }),
    total: field({ kind: "number", operators: numberOperators }),
    placedOn: field({ kind: "date" }),
    paid: field({ kind: "boolean" }),
  },
  { defaultLimit: 25 },
);
```

A page makes one state for a view of the list, and everything on the page
that shows or changes the view is handed a part of it:

```svelte
<script lang="ts">
  import { createQueryState, FilterBar } from "@privaty/ui-query";
  import { Column, Table } from "@privaty/ui-tables";
  import { orderQuery, orders } from "./orders.js";

  const list = createQueryState({
    definition: orderQuery,
    searchFields: ["customer"],
    presets: [{ key: "unpaid", label: "Unpaid only", on: { paid: { eq: false } } }],
    initialValue: { orderBy: [{ field: "placedOn", direction: "desc" }] },
  });

  // The rows are in the browser here, so the state filters, orders and pages them itself.
  const result = $derived(list.apply(orders));
</script>

<FilterBar
  queryState={list}
  fieldLabels={{
    customer: "Customer",
    status: "Status",
    total: "Total",
    placedOn: "Placed",
    paid: "Paid",
  }}
/>

<Table rows={result.rows} aria-label="Orders" {...list.table({ total: result.total })}>
  <Column field="customer" label="Customer" rowHeader sortable={list.canSort("customer")} />
  <Column field="status" label="Status" sortable={list.canSort("status")} />
  <Column field="total" label="Total" align="end" sortable={list.canSort("total")} />
  <Column field="placedOn" label="Placed" sortable={list.canSort("placedOn")} />
</Table>
```

- The state holds **one value**, a query in the engine's wire format, that
  is always valid against its definition. The search text, the presets and
  the conditions are read from that value, so a filter that came from
  elsewhere (a link, a saved view) shows as one built in the bar.
- `FilterBar` shows the search, the presets as toggles and selects, each
  condition as a chip that opens its editor, a button to add one, and one
  to clear back to the filter the view started with. The editor offers the
  operators the definition grants a field and a control for the operand
  that fits both: text, a number, a date, a choice among allowed values,
  yes or no. On a compact viewport it is a sheet.
- The package does not import `@privaty/ui-tables`, and a table knows
  nothing of queries. `list.table()` is an object of plain props.

## What the state hands out

| Member                                                     | For                                                                             |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `list.table({ total, loading })`                           | A `Table`: its order, page, page size, total and whether a filter is on         |
| `list.pagination({ total })`                               | Core's `Pagination`, for a list that is no table                                |
| `list.search()`                                            | Core's `SearchInput`, written once the typing has stopped                       |
| `list.apply(rows)`                                         | Rows held in the browser: filtered, ordered and sliced, with the total          |
| `list.value`, `list.text`                                  | The query to send to an API, as an object and as canonical text                 |
| `list.where`, `list.orderBy`, `list.page`, `list.pageSize` | The parts of the value, each of which can be written                            |
| `list.presetState`, `list.setPreset(key, state)`           | The presets, for controls of the page's own                                     |
| `list.filtered`, `list.clear()`, `list.reset()`            | Whether the filter differs from the one the view started with, and the way back |
| `list.canSort(field)`                                      | Whether the definition lets rows be ordered by a field                          |

## Rows from an API

The state never fetches. It says what to ask for: the page sends
`list.value` as a request body, or `list.text` as a parameter, and gives
the table the rows and the total of the answer.

```svelte
<Table rows={answer.rows} aria-label="Orders" {...list.table({ total: answer.total, loading })}>
  …
</Table>
```

The API checks the query again against its own definition, as it does with
every input. A front end that does not share the server's code can be sent
the definition as data: `describeQuery(definition)` of the engine is plain
JSON, and `createQueryState` takes it in place of a definition.

## A view in the address bar

With `url` a state starts with the view the address holds, writes its text
after a change, and follows the address when it changes: a reload, a link,
a step back and a step forward all show the view again.

```ts
import { createQueryState } from "@privaty/ui-query";
import { queryParam } from "@privaty/ui-query/sveltekit";

const list = createQueryState({ definition: orderQuery, url: queryParam("q") });
```

`queryParam` is the binding for a search parameter in SvelteKit. It
navigates, so that a load function runs again for the new view, and keeps
the other parameters, the focus and the scroll position. A load function
reads the same view with `resolveQueryValue`:

```ts
// +page.server.ts
import { resolveQueryValue } from "@privaty/ui-query";
import { orderQuery } from "./orders.js";

export const load = async ({ url }) => {
  const { value } = resolveQueryValue({ definition: orderQuery }, url.searchParams.get("q"));
  return { answer: await fetchOrders(value) };
};
```

Another router needs a binding of two functions, `read` and `write`
(`QueryUrlBinding`). The main entry imports nothing of a framework.

## Configuration

The labels of the bar, with a wording for every operator, are
`labels.filterBar` of core's config. Its look is `recipes.filterBar`, its
default props `defaults.FilterBar`, and its icon is `icons.filter`.

## Entry points

| Entry                         | Holds                                                           |
| ----------------------------- | --------------------------------------------------------------- |
| `@privaty/ui-query`           | `FilterBar`, `createQueryState`, `resolveQueryValue`, the types |
| `@privaty/ui-query/sveltekit` | `queryParam`. Needs `@sveltejs/kit` 3.4 or later                |
| `@privaty/ui-query/theme.css` | The package's stylesheet                                        |

Not in the package: a builder for nested `or` and `not` groups (such parts
of a filter are shown and can be removed, not edited), saved views, and
fetching. The specification is in [`specs/query-ui`](../../specs/query-ui).

## License

Apache-2.0
