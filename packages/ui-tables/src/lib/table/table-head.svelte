<!-- Internal. The header of a table: the group row where a column has a group, and the row of
     column headers. -->
<script lang="ts" generics="Row">
  import {
    getFieldContext,
    getUiConfig,
    Icon,
    IconButton,
    RequiredMarker,
    Truncate,
    VisuallyHidden,
  } from "@privaty/ui";
  import { useRecipe } from "@privaty/ui/recipes";
  import type { ColumnEntry } from "../column/entry.js";
  import { tableIcons, tableLabels } from "../config.js";
  import { directionOf, sortFieldOf } from "../data/sorting.js";
  import type { TableSortDirection, TableSortTerm } from "../data/types.js";
  import { tableRecipe } from "../theme/recipes.js";
  import type { RowTools } from "./tools.js";
  import type { TableClasses } from "./types.js";
  import type { Side, TableView } from "./view.svelte.js";

  interface Props {
    view: TableView<Row>;
    tools: RowTools<Row>;
    classes: TableClasses | undefined;
    sort: readonly TableSortTerm[];
    /** The header of a sortable column was pressed. */
    onsort: (column: ColumnEntry<Row>) => void;
    /** The table says where its rows stand among all there are: the rows of the head too. */
    placed: boolean;
  }

  const { view, tools, classes, sort, onsort, placed }: Props = $props();

  const config = getUiConfig();
  // The marker policy around the table: a fieldset or a form may have set one.
  const fields = getFieldContext();
  const recipe = useRecipe(tableRecipe);
  const icons = $derived(tableIcons(config));
  const labels = $derived(tableLabels(config));
  const said = { asc: "ascending", desc: "descending" } as const;
  // Whether an editor is open or not, so that no header moves as one opens. A header has no
  // room for "(optional)": the columns that are required are marked under that policy too.
  const marking = $derived(
    (tools.editor.creatable || tools.editor.editable) && fields.marker !== "none",
  );
</script>

{#snippet name(column: ColumnEntry<Row>, stop: boolean)}
  {#if column.width === undefined}
    {column.label}
  {:else}
    <Truncate focusable={stop && column.clippedFocusable}>{column.label}</Truncate>
  {/if}
{/snippet}

{#snippet label(column: ColumnEntry<Row>, stop: boolean)}
  {#if marking && column.required && column.editor}
    <!-- One box, so that the marker stands beside a label that clips. -->
    <span data-ui="table.header-label" class={recipe.part("headerLabel", classes?.headerLabel)}>
      {@render name(column, stop)}<RequiredMarker />
    </span>
  {:else}
    {@render name(column, stop)}
  {/if}
{/snippet}

<!-- An unsorted header shows what a press would give, dimmed, under the pointer and with focus. -->
{#snippet arrow(direction: TableSortDirection | undefined)}
  <Icon
    icon={direction === "desc" ? icons.sortDescending : icons.sortAscending}
    data-ui="table.sort-icon"
    class={recipe.part("sortIcon", classes?.sortIcon)}
  />
{/snippet}

<!-- The place of a column the table adds, over its header. -->
{#snippet beside(side: Side)}
  <td
    data-ui="table.group-header"
    {...view.side(side)}
    class={recipe.part("groupHeader", classes?.groupHeader)}
  ></td>
{/snippet}

<thead data-ui="table.head" class={recipe.part("head", classes?.head)}>
  {#if view.groups}
    <tr
      data-ui="table.group-row"
      aria-rowindex={placed ? 1 : undefined}
      class={recipe.part("groupRow", classes?.groupRow)}
    >
      {#if view.toggles}{@render beside("toggle")}{/if}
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
      {#if view.acting}{@render beside("actions")}{/if}
    </tr>
  {/if}
  <tr
    data-ui="table.header-row"
    aria-rowindex={placed ? (view.groups ? 2 : 1) : undefined}
    class={recipe.part("headerRow", classes?.headerRow)}
  >
    {#if view.toggles}
      <th
        scope="col"
        data-ui="table.toggle-header"
        {...view.side("toggle")}
        class={recipe.part("toggleHeader", classes?.toggleHeader)}
      >
        <VisuallyHidden>{labels.details}</VisuallyHidden>
      </th>
    {/if}
    {#each view.columns as column (column.field)}
      {@const direction = directionOf(sort, sortFieldOf(column))}
      <th
        scope="col"
        data-ui="table.header"
        {...view.place(column)}
        aria-sort={direction && said[direction]}
        data-sortable={column.sortable ? "" : undefined}
        data-sort={column.sortable || direction !== undefined ? "" : undefined}
        class={recipe.part("header", [classes?.header, column.classes?.header])}
      >
        {#if column.sortable}
          <button
            type="button"
            data-ui="table.sort"
            class={recipe.part("sort", classes?.sort)}
            onclick={() => {
              onsort(column);
            }}
          >
            {@render label(column, false)}
            {@render arrow(direction)}
          </button>
        {:else if direction !== undefined}
          <!-- An order that was set from outside, on a column the user cannot sort by. -->
          <span data-ui="table.sort" class={recipe.part("sort", classes?.sort)}>
            {@render label(column, true)}
            {@render arrow(direction)}
          </span>
        {:else}
          {@render label(column, true)}
        {/if}
      </th>
    {/each}
    {#if view.acting}
      <th
        scope="col"
        data-ui="table.actions-header"
        {...view.side("actions")}
        data-adds={tools.editor.creatable ? "" : undefined}
        class={recipe.part("actionsHeader", classes?.actionsHeader)}
      >
        {#if tools.editor.creatable}
          <VisuallyHidden>{labels.actions}</VisuallyHidden>
          <!-- One editor is open at a time, and none opens while one is being saved. -->
          <IconButton
            id="{tools.id}-add"
            icon={config.icons.plus}
            label={labels.add}
            data-action="add"
            disabled={tools.editor.creating !== undefined || tools.editor.saving}
            onclick={() => {
              tools.editor.start({ mode: "create" });
            }}
          />
        {:else}
          {labels.actions}
        {/if}
      </th>
    {/if}
  </tr>
</thead>
