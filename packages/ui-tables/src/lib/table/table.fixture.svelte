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

<div data-test="box" data-ref={ref?.dataset.ui} class={box}>
  {#if above}<div data-test="above" class="h-10 shrink-0">Above</div>{/if}
  <Table
    {rows}
    aria-label={label ?? undefined}
    {...rest}
    bind:ref
    empty={ownEmpty ? own : undefined}
  >
    {#each columns as { loud: isLoud, counted: isCounted, key, ...column } (key ?? column.field)}
      <Column
        {...column}
        cell={isLoud ? loud : undefined}
        summary={isCounted ? counted : undefined}
      />
    {/each}
  </Table>
</div>
