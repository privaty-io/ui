<!-- Internal. The summary row of a table. -->
<script lang="ts" generics="Row">
  import { useRecipe } from "@privaty/ui/recipes";
  import { tableRecipe } from "../theme/recipes.js";
  import type { TableClasses } from "./types.js";
  import type { Side, TableView } from "./view.svelte.js";

  interface Props {
    view: TableView<Row>;
    /** The rows that are shown. */
    rows: readonly Row[];
    /** Every row the table holds. */
    allRows: readonly Row[];
    /** The row's place among all there are, where the table says such places. */
    place: number | undefined;
    classes: TableClasses | undefined;
  }

  const { view, rows, allRows, place, classes }: Props = $props();

  const recipe = useRecipe(tableRecipe);
</script>

<!-- The place of a column the table adds, under its cells. -->
{#snippet beside(side: Side)}
  <td data-ui="table.summary" {...view.side(side)} class={recipe.part("summary", classes?.summary)}
  ></td>
{/snippet}

{#if view.summarized}
  <tfoot data-ui="table.foot" class={recipe.part("foot", classes?.foot)}>
    <tr aria-rowindex={place}>
      {#if view.toggles}{@render beside("toggle")}{/if}
      {#each view.columns as column (column.field)}
        <td
          data-ui="table.summary"
          {...view.place(column)}
          class={recipe.part("summary", [classes?.summary, column.classes?.summary])}
        >
          {#if column.summary}{@render column.summary({ rows, allRows })}{/if}
        </td>
      {/each}
      {#if view.acting}{@render beside("actions")}{/if}
    </tr>
  </tfoot>
{/if}
