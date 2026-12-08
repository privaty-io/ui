<script lang="ts">
  import { navigating, page } from "$app/state";
  import { SearchInput, Tile } from "@privaty/ui";
  import { createQueryState } from "@privaty/ui-query";
  import { queryParam } from "@privaty/ui-query/sveltekit";
  import { Column, Table } from "@privaty/ui-tables";
  import { asCount, asMoney } from "../table/data.js";
  import { fetched, fetchedParam, type Answer } from "./suppliers.js";

  // What the page's load function fetched for the view in the address.
  const { answer }: { answer: Answer } = $props();

  // The state filters nothing: it keeps its view in the address, and each change goes to the
  // same page with the new view, where the load function runs again. A change is a step the
  // back button undoes here.
  const list = createQueryState({ ...fetched, url: queryParam(fetchedParam, { history: "push" }) });

  // On its way to another view of this table. Another view of the page changes the address
  // as well, and asks for no rows here.
  const loading = $derived(
    navigating.to !== null &&
      navigating.to.url.searchParams.get(fetchedParam) !== page.url.searchParams.get(fetchedParam),
  );
</script>

<Tile
  title="Rows a load function fetched"
  description="The state filters nothing here. Its view is in the address, the page's load function reads it there and asks an API that takes its time, and the table is told the total and that it is loading: the rows of the last answer stay under the overlay. Each change is a step in the history, so the back button returns to the view before."
>
  <div class="mb-3" data-test="asked-controls">
    <SearchInput {...list.search()} labelPlacement="hidden" class="w-64 max-w-full" />
  </div>
  <div data-test="asked">
    <Table
      rows={answer.rows}
      aria-label="Suppliers from an API"
      {...list.table({ total: answer.total, loading })}
    >
      <Column field="name" label="Name" rowHeader sortable={list.canSort("name")} />
      <Column field="city" label="City" sortable={list.canSort("city")} />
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
  <p class="mt-3 font-mono text-ui-xs break-all text-ui-muted" data-test="asked-state">
    {list.text}
  </p>
</Tile>
