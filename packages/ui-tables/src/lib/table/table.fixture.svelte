<script lang="ts">
  import Column from "../column/column.svelte";
  import type { ColumnCellArgs, ColumnSummaryArgs } from "../column/types.js";
  import type { Person, TablePage } from "./table.fixture.js";
  import Table from "./table.svelte";

  let {
    rows,
    columns,
    box,
    label = "People",
    ownEmpty = false,
    above = false,
    loose = false,
    sort = $bindable(),
    page = $bindable(),
    pageSize = $bindable(),
    ref = $bindable(),
    ...rest
  }: TablePage = $props();
</script>

{#snippet loud({ row, value, text }: ColumnCellArgs<Person>)}
  <em data-test="loud">{row.name}|{typeof value}|{text}</em>
{/snippet}

{#snippet counted({ rows: shown, allRows }: ColumnSummaryArgs<Person>)}
  <span data-test="counted">{shown.length}/{allRows.length}</span>
{/snippet}

{#snippet own({ filtered }: { filtered: boolean })}
  <p data-test="own-empty">Nobody{filtered ? " matches" : ""}</p>
{/snippet}

{#snippet listed()}
  {#each columns as { loud: isLoud, counted: isCounted, key, ...column } (key ?? column.field)}
    <Column
      {...column}
      cell={isLoud ? loud : undefined}
      summary={isCounted ? counted : undefined}
    />
  {/each}
{/snippet}

<!-- What the page holds of the table's state is written on the box, for a test to read. -->
<div
  data-test="box"
  data-ref={ref?.dataset.ui}
  data-sort={JSON.stringify(sort ?? null)}
  data-page={page}
  data-size={pageSize}
  class={box}
>
  {#if above}<div data-test="above" class="h-10 shrink-0">Above</div>{/if}
  {#if loose}
    <!-- Passed as plain values: the page is told through the callbacks, and follows or not. -->
    <Table
      {rows}
      aria-label={label ?? undefined}
      {sort}
      {page}
      {pageSize}
      {...rest}
      empty={ownEmpty ? own : undefined}
    >
      {@render listed()}
    </Table>
  {:else}
    <Table
      {rows}
      aria-label={label ?? undefined}
      {...rest}
      bind:sort
      bind:page
      bind:pageSize
      bind:ref
      empty={ownEmpty ? own : undefined}
    >
      {@render listed()}
    </Table>
  {/if}
</div>
