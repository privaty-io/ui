<!-- Internal. The bar under a table that is shown a page at a time: which rows are on screen,
     and core's pagination. It stands outside what scrolls and outside what loads. -->
<script lang="ts" generics="Row">
  import { getUiConfig, Pagination } from "@privaty/ui";
  import { useRecipe } from "@privaty/ui/recipes";
  import { tableLabels } from "../config.js";
  import { tableRecipe } from "../theme/recipes.js";
  import type { TableOrder } from "./order.svelte.js";
  import type { TableClasses } from "./types.js";

  interface Props {
    order: TableOrder<Row>;
    loading: boolean;
    pageSizeOptions: readonly number[] | undefined;
    classes: TableClasses | undefined;
  }

  const { order, loading, pageSizeOptions, classes }: Props = $props();

  const config = getUiConfig();
  const recipe = useRecipe(tableRecipe);
  const labels = $derived(tableLabels(config));
</script>

<div data-ui="table.pagination" class={recipe.part("pagination", classes?.pagination)}>
  {#if order.range}
    {@const { from, to, total } = order.range}
    <p data-ui="table.row-summary" class={recipe.part("rowSummary", classes?.rowSummary)}>
      {labels.rowSummary(from, to, total)}
    </p>
  {/if}
  <!-- The page and its size are the table's to hold: the control is told, and tells. -->
  <Pagination
    class="ms-auto"
    page={order.page}
    pageSize={order.pageSize}
    total={order.total ?? 0}
    {pageSizeOptions}
    disabled={loading}
    onpagechange={(page) => {
      order.goTo(page, "page");
    }}
    onpagesizechange={(pageSize) => {
      order.resize(pageSize);
    }}
  />
</div>
