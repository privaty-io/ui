<script lang="ts">
  import { SearchInput, Tile } from "@privaty/ui";
  import { createQueryState } from "@privaty/ui-query";
  import { Column, Table } from "@privaty/ui-tables";
  import { asCount, asMoney } from "../table/data.js";
  import { answerTo, supplierQuery, type Answer } from "./suppliers.js";

  const list = createQueryState({
    definition: supplierQuery,
    pageSize: 5,
    searchFields: ["name"],
    initialValue: { orderBy: [{ field: "revenue", direction: "desc" }] },
  });

  // An API that takes its time. The page sends the state's value as it is, says `loading`
  // until the rows for it are there, and keeps the answer to the last thing it asked alone.
  let answer = $state.raw<Answer>(answerTo(list.value));
  let loading = $state(false);
  let asked = 0;
  let first = true;

  $effect(() => {
    const query = list.value;
    if (first) {
      first = false;
      return;
    }
    asked += 1;
    const mine = asked;
    loading = true;
    setTimeout(() => {
      if (mine !== asked) return;
      answer = answerTo(query);
      loading = false;
    }, 700);
  });
</script>

<Tile
  title="Rows from an API"
  description="The state filters nothing here. The page sends its value to an API that answers after a moment, and tells the table the total and that it is loading: the rows of the last answer stay under the overlay."
>
  <div class="mb-3">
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
