<script lang="ts">
  import { Badge, Button, SearchInput, Select, Tile, ToggleButton } from "@privaty/ui";
  import { createQueryState } from "@privaty/ui-query";
  import { Column, Table } from "@privaty/ui-tables";
  import { asCount, asMoney } from "../table/data.js";
  import ApiTile from "./api-tile.svelte";
  import CardsTile from "./cards-tile.svelte";
  import { active, size, supplierQuery, suppliers, type Supplier } from "./suppliers.js";

  const tones = { active: "positive", paused: "warning", new: "info" } as const;

  // One state for the view: the search field, the two presets and the table each show a part
  // of its one value, and change that part.
  const list = createQueryState({
    definition: supplierQuery,
    pageSize: 5,
    pageSizeOptions: [5, 10],
    searchFields: ["name", "city"],
    presets: [active, size],
    initialValue: { orderBy: [{ field: "name" }] },
  });

  // Every supplier is in the browser, so the state filters, orders and slices them itself.
  const result = $derived(list.apply(suppliers));
</script>

<Tile
  title="A table on a query state"
  description="The search, the presets and the table are views of one query value. A header orders, the pagination pages, and each change of the filter returns to the first page. Status has no control in its header: the definition lets no rows be ordered by it."
>
  <div class="mb-3 flex flex-wrap items-center gap-2" data-test="controls">
    <SearchInput {...list.search()} labelPlacement="hidden" class="w-64 max-w-full" />
    <ToggleButton
      pressed={list.presetState.active === true}
      onpressedchange={(pressed) => {
        list.setPreset("active", pressed);
      }}
    >
      {active.label}
    </ToggleButton>
    <Select
      label={size.label}
      labelPlacement="hidden"
      class="w-44"
      clearable={false}
      options={size.options.map(({ value, label }) => ({ value, label: label ?? value }))}
      value={String(list.presetState.size)}
      onvaluechange={(value) => {
        if (value !== null) list.setPreset("size", value);
      }}
    />
    <Button
      variant="ghost"
      disabled={!list.filtered}
      onclick={() => {
        list.clear();
      }}
    >
      Clear filter
    </Button>
  </div>
  <div data-test="driven">
    <Table rows={result.rows} aria-label="Suppliers" {...list.table({ total: result.total })}>
      <Column field="name" label="Name" rowHeader sortable={list.canSort("name")} />
      <Column field="city" label="City" sortable={list.canSort("city")} />
      <Column field="status" label="Status" sortable={list.canSort("status")}>
        {#snippet cell({ row }: { row: Supplier })}
          <Badge tone={tones[row.status]}>{row.status}</Badge>
        {/snippet}
      </Column>
      <Column
        field="orders"
        label="Orders"
        align="end"
        format={asCount}
        sortable={list.canSort("orders")}
      />
      <Column
        field="revenue"
        label="Revenue"
        align="end"
        format={asMoney}
        sortable={list.canSort("revenue")}
      />
    </Table>
  </div>
  <p class="mt-3 font-mono text-ui-xs break-all text-ui-muted" data-test="query-state">
    {list.text === "" ? "(the empty query)" : list.text}
  </p>
</Tile>

<ApiTile />
<CardsTile />
