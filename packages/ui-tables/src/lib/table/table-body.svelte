<!-- Internal. The rows of a table, and what stands in their place where there are none. -->
<script lang="ts" generics="Row">
  import { EmptyState, type Size } from "@privaty/ui";
  import { useRecipe } from "@privaty/ui/recipes";
  import type { Snippet } from "svelte";
  import CreateRow from "../editor/create-row.svelte";
  import { tableRecipe } from "../theme/recipes.js";
  import type { KeyedRow } from "./rows.js";
  import TableRow from "./table-row.svelte";
  import type { RowTools } from "./tools.js";
  import type { TableClasses, TableEmptyArgs } from "./types.js";
  import type { TableView } from "./view.svelte.js";

  interface Props {
    view: TableView<Row>;
    tools: RowTools<Row>;
    rows: readonly KeyedRow<Row>[];
    /** The place of the first row among all there are, where the table says such places. */
    first: number | undefined;
    classes: TableClasses | undefined;
    /** There are no rows, and none are on their way. */
    blank: boolean;
    filtered: boolean;
    /** What the empty table says by itself. */
    title: string;
    size: Size;
    empty: Snippet<[TableEmptyArgs]> | undefined;
  }

  const { view, tools, rows, first, classes, blank, filtered, title, size, empty }: Props =
    $props();

  const recipe = useRecipe(tableRecipe);
  const creating = $derived(tools.editor.creating);
</script>

<tbody data-ui="table.body" class={recipe.part("body", classes?.body)}>
  {#if creating}
    {#key creating.id}<CreateRow {view} {tools} session={creating} {classes} />{/key}
  {/if}
  {#each tools.editor.listed(rows) as entry, index (entry.name)}
    <TableRow
      {view}
      {tools}
      {entry}
      place={first === undefined ? undefined : first + index}
      {classes}
    />
  {/each}
  {#if blank && !creating}
    <tr>
      <td data-ui="table.empty" colspan={view.span} class={recipe.part("empty", classes?.empty)}>
        <!-- As wide as what is seen of the table, and it stays there: what spans the table does
             not ride along when the columns scroll. -->
        <div class="sticky start-0 w-(--ui-table-view-width,100cqw)">
          {#if empty}
            {@render empty({ filtered })}
          {:else}
            <EmptyState {title} {size} />
          {/if}
        </div>
      </td>
    </tr>
  {/if}
  {#if view.summarized}
    <!-- The one row without a height of its own. With a summary the table is as tall as its
         scroller, and what is left over goes here: the rows keep their height and the summary
         rests at the bottom edge. -->
    <tr aria-hidden="true"><td colspan={view.span} class="p-0"></td></tr>
  {/if}
</tbody>
