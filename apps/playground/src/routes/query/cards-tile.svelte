<script lang="ts">
  import { Pagination, SearchInput, Switch, Tile } from "@privaty/ui";
  import { createQueryState } from "@privaty/ui-query";
  import { asMoney } from "../table/data.js";
  import { supplierQuery, suppliers } from "./suppliers.js";

  const list = createQueryState({
    definition: supplierQuery,
    pageSize: 6,
    searchFields: ["name", "city"],
    initialValue: { orderBy: [{ field: "name" }] },
  });

  let few = $state(false);
  const result = $derived(list.apply(few ? suppliers.slice(0, 4) : suppliers));
</script>

<Tile
  title="A list that is no table"
  description="Cards under core's Pagination, which the state hands its props as it does a table. Nothing here notices a page that is gone, so the state goes to the last page itself: go to page 3 and leave four suppliers."
>
  <div class="mb-3 flex flex-wrap items-center gap-4">
    <SearchInput {...list.search()} labelPlacement="hidden" class="w-64 max-w-full" />
    <Switch label="Only four suppliers" bind:checked={few} />
  </div>
  <ul class="mb-3 grid grid-cols-3 gap-2 max-ui-compact:grid-cols-1" data-test="cards">
    {#each result.rows as supplier (supplier.id)}
      <li class="min-w-0 rounded-ui-control border-ui border-ui-line p-3">
        <p class="truncate font-ui-strong">{supplier.name}</p>
        <p class="text-ui-sm text-ui-muted">{supplier.city}, {asMoney(supplier.revenue)}</p>
      </li>
    {:else}
      <li class="col-span-full text-ui-sm text-ui-muted">No supplier matches.</li>
    {/each}
  </ul>
  <Pagination {...list.pagination({ total: result.total })} />
  <p class="mt-3 font-mono text-ui-xs break-all text-ui-muted" data-test="cards-state">
    {list.text}
  </p>
</Tile>
