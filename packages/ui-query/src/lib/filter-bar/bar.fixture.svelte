<script lang="ts">
  import "../testing/tailwind.fixture.css";
  import { SearchInput, setUiConfig } from "@privaty/ui";
  import { untrack } from "svelte";
  import { createQueryState } from "../state/create.svelte.js";
  import { productMetadata, productQuery, type ProductFields } from "../state/products.fixture.js";
  import type { AnyQueryState, QueryState } from "../state/types.js";
  import type { BarPage } from "./bar.fixture.js";
  import FilterBar from "./filter-bar.svelte";

  const {
    options,
    bar,
    sent = false,
    outside = false,
    config,
    onchange,
    onsubmit,
  }: BarPage = $props();

  const around = untrack(() => config);
  if (around !== undefined) setUiConfig(around);

  const settings = {
    searchFields: ["name"],
    ...untrack(() => options),
  };
  const typed = createQueryState({
    definition: productQuery,
    ...settings,
    onchange: (value, detail) => {
      onchange?.(value, detail);
    },
  });
  // The same view from what a front end is sent that does not share the server's code.
  const plain: AnyQueryState | undefined = untrack(() => sent)
    ? createQueryState({ ...settings, definition: productMetadata })
    : undefined;
  const list = plain ?? typed;

  export function state(): QueryState<ProductFields> {
    return typed;
  }
</script>

{#snippet content()}
  {#if outside}<SearchInput {...list.search()} labelPlacement="hidden" data-test="outside" />{/if}
  <FilterBar queryState={list} {...bar}>
    <button type="button" data-test="extra">Export</button>
  </FilterBar>
{/snippet}

<div
  data-test="box"
  class="w-[44rem] p-4"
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
      {@render content()}
      <button type="submit" data-test="submit">Submit</button>
    </form>
  {:else}
    {@render content()}
  {/if}
</div>
