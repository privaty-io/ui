<script lang="ts">
  import "../testing/tailwind.fixture.css";
  import { Pagination, SearchInput, setUiConfig } from "@privaty/ui";
  import { Column, Table } from "@privaty/ui-tables";
  import { untrack } from "svelte";
  import { createQueryState } from "./create.svelte.js";
  import type { ListPage } from "./list.fixture.js";
  import { productQuery, products, type ProductFields } from "./products.fixture.js";
  import type { QueryState } from "./types.js";

  const {
    options,
    plain = false,
    count = products.length,
    sortAll = false,
    config,
    onchange,
    onsubmit,
  }: ListPage = $props();

  const around = untrack(() => config);
  if (around !== undefined) setUiConfig(around);

  const list = createQueryState({
    definition: productQuery,
    pageSize: 5,
    searchFields: ["name"],
    ...untrack(() => options),
    onchange: (value, detail) => {
      onchange?.(value, detail);
    },
  });
  const result = $derived(list.apply(products.slice(0, count)));

  export function state(): QueryState<ProductFields> {
    return list;
  }
</script>

{#snippet search()}
  <SearchInput {...list.search()} labelPlacement="hidden" data-test="search" />
{/snippet}

<div
  data-test="box"
  class="w-[40rem]"
  style="--ui-duration-fast: 0s; --ui-duration-normal: 0s; --ui-duration-slow: 0s"
  data-text={list.text}
>
  {#if onsubmit}
    <form
      onsubmit={(event) => {
        event.preventDefault();
        onsubmit();
      }}
    >
      {@render search()}
    </form>
  {:else}
    {@render search()}
  {/if}
  {#if plain}
    <ul>
      {#each result.rows as row (row.id)}<li data-test="line">{row.name}</li>{/each}
    </ul>
    <Pagination {...list.pagination({ total: result.total })} />
  {:else}
    <Table rows={result.rows} aria-label="Products" {...list.table({ total: result.total })}>
      <Column field="name" label="Name" rowHeader sortable={list.canSort("name")} />
      <Column field="price" label="Price" align="end" sortable={list.canSort("price")} />
      <Column field="category" label="Category" sortable={sortAll || list.canSort("category")} />
    </Table>
  {/if}
</div>
