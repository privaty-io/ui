<script lang="ts">
  import { Badge, Button, formatDate, SearchInput, Switch, Tile } from "@privaty/ui";
  import { createQueryState, FilterBar } from "@privaty/ui-query";
  import { Column, Table } from "@privaty/ui-tables";
  import {
    asMoney,
    fieldLabels,
    formatValue,
    orderMetadata,
    orderQuery,
    orders,
    size,
    unpaid,
    type Order,
  } from "./orders.js";

  const tones = { open: "info", shipped: "positive", cancelled: "neutral" } as const;

  // One state, and two views of it: the bar changes its filter, the table its order and page.
  const list = createQueryState({
    definition: orderQuery,
    pageSizeOptions: [6, 12],
    searchFields: ["customer"],
    presets: [unpaid, size],
    initialValue: { orderBy: [{ field: "placedOn", direction: "desc" }] },
  });
  const result = $derived(list.apply(orders));

  // What a front end has that was sent the definition as data, and a view that starts with a
  // condition: Clear returns to it.
  const sent = createQueryState({
    definition: orderMetadata,
    paginated: false,
    searchFields: ["customer"],
    initialValue: { where: { status: { eq: "open" } } },
  });
  const found = $derived(sent.apply(orders));
  let disabled = $state(false);
  let top = $state(false);

  let submitted = $state(0);
  const inForm = createQueryState({ definition: orderQuery, searchFields: ["customer"] });
</script>

<h1 class="sr-only">FilterBar</h1>

<Tile
  title="A filter bar over a table"
  description="The search, the presets, the chips and their editor are views of the state's filter, and the table of its order and its page. Press Filter, type and press Enter."
>
  <FilterBar queryState={list} {fieldLabels} {formatValue} class="mb-3" data-test="bar">
    <Button variant="ghost">Export</Button>
  </FilterBar>
  <div data-test="orders">
    <Table rows={result.rows} aria-label="Orders" {...list.table({ total: result.total })}>
      <Column field="id" label="Order" rowHeader sortable={false} />
      <Column field="customer" label="Customer" sortable={list.canSort("customer")} />
      <Column field="status" label="Status" sortable={list.canSort("status")}>
        {#snippet cell({ row }: { row: Order })}
          <Badge tone={tones[row.status]}>{row.status}</Badge>
        {/snippet}
      </Column>
      <Column
        field="total"
        label="Total"
        align="end"
        format={asMoney}
        sortable={list.canSort("total")}
      />
      <Column field="placedOn" label="Placed" sortable={list.canSort("placedOn")}>
        {#snippet cell({ row }: { row: Order })}{formatDate(row.placedOn)}{/snippet}
      </Column>
      <Column field="shippedOn" label="Shipped" sortable={list.canSort("shippedOn")}>
        {#snippet cell({ row }: { row: Order })}{formatDate(row.shippedOn)}{/snippet}
      </Column>
      <Column field="paid" label="Paid" sortable={list.canSort("paid")}>
        {#snippet cell({ row }: { row: Order })}{row.paid ? "Yes" : "No"}{/snippet}
      </Column>
    </Table>
  </div>
  <p class="mt-3 font-mono text-ui-xs break-all text-ui-muted" data-test="bar-state">
    {list.text === "" ? "(the empty query)" : list.text}
  </p>
</Tile>

<Tile
  title="From metadata, with a search elsewhere"
  description="The definition came as data. The bar offers three of its fields, leaves the search to the field above it, and starts with a condition that Clear returns to."
>
  <div class="mb-3 flex flex-wrap items-center gap-4">
    <SearchInput {...sent.search()} labelPlacement="hidden" class="w-64 max-w-full" />
    <Switch label="Disabled" bind:checked={disabled} />
    <Switch label="Labels above the boxes" bind:checked={top} />
    <Button
      variant="ghost"
      onclick={() => {
        sent.where = { or: [{ paid: { eq: true } }, { total: { gt: 1500 } }] };
      }}
    >
      Set a group the bar cannot edit
    </Button>
  </div>
  <FilterBar
    queryState={sent}
    fields={["status", "placedOn", "total"]}
    {fieldLabels}
    search={false}
    {disabled}
    editorLabelPlacement={top ? "top" : undefined}
    data-test="sent"
  />
  <p class="mt-3 text-ui-sm text-ui-muted" data-test="sent-count">
    {found.total} of {orders.length} orders match.
  </p>
  <p class="mt-1 font-mono text-ui-xs break-all text-ui-muted" data-test="sent-state">
    {sent.text === "" ? "(the empty query)" : sent.text}
  </p>
</Tile>

<Tile
  title="In a form, in a narrow box"
  description="Enter in the search and in the editor never submits the form the bar stands in. The row wraps where it has no room, and the search takes a row of its own."
>
  <form
    class="w-80 max-w-full resize-x overflow-auto rounded-ui-control border-ui border-ui-line p-3"
    onsubmit={(event) => {
      event.preventDefault();
      submitted += 1;
    }}
  >
    <FilterBar queryState={inForm} {fieldLabels} data-test="in-form" />
    <div class="mt-3 flex items-center gap-3">
      <Button type="submit">Submit</Button>
      <span class="text-ui-sm text-ui-muted" data-test="submitted">Submitted {submitted} times</span
      >
    </div>
  </form>
</Tile>
