<!-- Internal. The header of a table: the group row where a column has a group, and the row of
     column headers. -->
<script lang="ts" generics="Row">
  import { Truncate } from "@privaty/ui";
  import { useRecipe } from "@privaty/ui/recipes";
  import { tableRecipe } from "../theme/recipes.js";
  import type { TableClasses } from "./types.js";
  import type { TableView } from "./view.svelte.js";

  interface Props {
    view: TableView<Row>;
    classes: TableClasses | undefined;
  }

  const { view, classes }: Props = $props();

  const recipe = useRecipe(tableRecipe);
</script>

<thead data-ui="table.head" class={recipe.part("head", classes?.head)}>
  {#if view.groups}
    <tr data-ui="table.group-row" class={recipe.part("groupRow", classes?.groupRow)}>
      {#each view.groups as cell (`${cell.label ?? ""}:${cell.columns.at(0)?.field ?? ""}`)}
        {#if cell.label === undefined}
          <!-- The place of a column that has no group, or has left it for an edge. -->
          {#each cell.columns as column (column.field)}
            <td
              data-ui="table.group-header"
              {...view.place(column)}
              class={recipe.part("groupHeader", classes?.groupHeader)}
            ></td>
          {/each}
        {:else}
          <th
            scope="colgroup"
            colspan={cell.columns.length}
            data-ui="table.group-header"
            class={recipe.part("groupHeader", classes?.groupHeader)}
          >
            <span
              data-ui="table.group-label"
              class={recipe.part("groupLabel", classes?.groupLabel)}
            >
              {cell.label}
            </span>
          </th>
        {/if}
      {/each}
    </tr>
  {/if}
  <tr data-ui="table.header-row" class={recipe.part("headerRow", classes?.headerRow)}>
    {#each view.columns as column (column.field)}
      <th
        scope="col"
        data-ui="table.header"
        {...view.place(column)}
        class={recipe.part("header", [classes?.header, column.classes?.header])}
      >
        {#if column.width === undefined}
          {column.label}
        {:else}
          <Truncate focusable={column.clippedFocusable}>{column.label}</Truncate>
        {/if}
      </th>
    {/each}
  </tr>
</thead>
