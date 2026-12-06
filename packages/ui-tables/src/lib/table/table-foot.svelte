<!-- Internal. The summary row of a table. -->
<script lang="ts" generics="Row">
  import { useRecipe } from "@privaty/ui/recipes";
  import { tableRecipe } from "../theme/recipes.js";
  import type { TableClasses } from "./types.js";
  import type { TableView } from "./view.svelte.js";

  interface Props {
    view: TableView<Row>;
    /** The rows that are shown. */
    rows: readonly Row[];
    /** Every row the table holds. */
    allRows: readonly Row[];
    classes: TableClasses | undefined;
  }

  const { view, rows, allRows, classes }: Props = $props();

  const recipe = useRecipe(tableRecipe);
</script>

{#if view.summarized}
  <tfoot data-ui="table.foot" class={recipe.part("foot", classes?.foot)}>
    <tr>
      {#each view.columns as column (column.field)}
        <td
          data-ui="table.summary"
          {...view.place(column)}
          class={recipe.part("summary", [classes?.summary, column.classes?.summary])}
        >
          {#if column.summary}{@render column.summary({ rows, allRows })}{/if}
        </td>
      {/each}
    </tr>
  </tfoot>
{/if}
