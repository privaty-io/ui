<!-- Internal. One row of a table, and under it its detail while that is open. While the row is
     edited its editable columns hold their controls, and its actions cell the editor's form. -->
<script lang="ts" generics="Row">
  import { getUiConfig, Icon, Truncate } from "@privaty/ui";
  import { useRecipe } from "@privaty/ui/recipes";
  import { untrack } from "svelte";
  import { tableLabels } from "../config.js";
  import EditorActions from "../editor/editor-actions.svelte";
  import EditorControl from "../editor/editor-control.svelte";
  import EditorMessages from "../editor/editor-messages.svelte";
  import { tableRecipe } from "../theme/recipes.js";
  import RowActions from "./row-actions.svelte";
  import { rowId, type KeyedRow } from "./rows.js";
  import type { RowTools } from "./tools.js";
  import type { TableClasses } from "./types.js";
  import type { TableView } from "./view.svelte.js";

  interface Props {
    view: TableView<Row>;
    tools: RowTools<Row>;
    entry: KeyedRow<Row>;
    /** The row's place among all there are, where the table says such places. */
    place: number | undefined;
    classes: TableClasses | undefined;
  }

  const { view, tools, entry, place, classes }: Props = $props();

  const config = getUiConfig();
  const recipe = useRecipe(tableRecipe);
  const labels = $derived(tableLabels(config));
  const base = $derived(rowId(tools.id, entry.name));
  const session = $derived(tools.editor.of(entry));
  const open = $derived(tools.detail !== undefined && tools.expansion.has(entry.key));
  // What a control of the row is described by: the cell that says which row it is.
  const described = $derived(view.rowHeader ? `${base}-header` : undefined);

  let toggle = $state<HTMLButtonElement | null>(null);
  let area = $state<HTMLTableRowElement | null>(null);

  // A detail that is closed with the focus in it hands the focus to its toggle.
  $effect.pre(() => {
    if (open) return;
    untrack(() => {
      if (area?.contains(document.activeElement) === true) toggle?.focus();
    });
  });
</script>

<tr
  data-ui="table.row"
  data-editing={session ? "" : undefined}
  data-expanded={open ? "" : undefined}
  aria-rowindex={place}
  class={recipe.part("row", classes?.row)}
>
  {#if view.toggles}
    <td
      data-ui="table.toggle-cell"
      {...view.side("toggle")}
      class={recipe.part("toggleCell", classes?.toggleCell)}
    >
      {#if entry.key !== undefined}
        {@const key = entry.key}
        <button
          type="button"
          data-ui="table.toggle"
          bind:this={toggle}
          aria-label={labels.details}
          aria-describedby={described}
          aria-expanded={open}
          aria-controls={open ? `${base}-detail` : undefined}
          class={recipe.part("toggle", classes?.toggle)}
          onclick={() => {
            tools.expansion.toggle(key);
          }}
        >
          <Icon icon={config.icons.chevronRight} />
        </button>
      {/if}
    </td>
  {/if}
  {#each view.columns as column (column.field)}
    <!-- A column that came while the editor was open has no field in it. -->
    {@const field = session?.plan.fields.get(column.field)}
    <svelte:element
      this={column.rowHeader ? "th" : "td"}
      scope={column.rowHeader ? "row" : undefined}
      id={column === view.rowHeader ? described : undefined}
      data-ui="table.cell"
      {...view.place(column)}
      data-editor={field ? "" : undefined}
      data-flush={field && tools.labelPlacement === "hidden" ? "" : undefined}
      class={recipe.part("cell", [classes?.cell, column.classes?.cell])}
    >
      {#if session && field}
        {#key session.id}
          <EditorControl {tools} {session} {column} {field} row={entry.row} />
        {/key}
      {:else}
        {@const value = column.value(entry.row)}
        {@const text = column.text(value, entry.row)}
        {#if column.cell}
          {@render column.cell({ row: entry.row, value, text })}
        {:else if column.width === undefined}
          {text}
        {:else}
          <Truncate focusable={column.clippedFocusable}>{text}</Truncate>
        {/if}
      {/if}
    </svelte:element>
  {/each}
  {#if view.acting}
    <td
      data-ui="table.actions"
      {...view.side("actions")}
      class={recipe.part("actions", classes?.actions)}
    >
      {#if session}
        {#key session.id}<EditorActions {tools} {session} row={entry.row} />{/key}
      {:else}
        <RowActions {tools} {entry} {base} {described} />
      {/if}
    </td>
  {/if}
</tr>
{#if session}
  {#key session.id}<EditorMessages {session} span={view.span} {place} {classes} />{/key}
{/if}
{#if open && entry.key !== undefined}
  <!-- It has the place of its row: it is no row of the rows there are. -->
  <tr
    data-ui="table.detail-row"
    id="{base}-detail"
    bind:this={area}
    aria-rowindex={place}
    class={recipe.part("detailRow", classes?.detailRow)}
  >
    <td data-ui="table.detail" colspan={view.span} class={recipe.part("detail", classes?.detail)}>
      <!-- As wide as what is seen of the table, and it stays there. What is wider scrolls
           inside it. -->
      <div class="sticky start-0 w-(--ui-table-view-width,100cqw) overflow-x-auto">
        {@render tools.detail?.({ row: entry.row, key: entry.key })}
      </div>
    </td>
  </tr>
{/if}
