<!-- The tiles of the table's page whose rows do something: open a detail, and leave. -->
<script lang="ts">
  import { Button, IconButton, Switch, Tile, type Key } from "@privaty/ui";
  import { Column, Table } from "@privaty/ui-tables";
  import Copy from "@lucide/svelte/icons/copy";
  import {
    asCount,
    asMoney,
    budgets,
    months,
    sum,
    suppliers,
    type Budget,
    type Supplier,
  } from "./data.js";

  let expanded = $state<Key[]>([2]);

  let kept = $state(suppliers.slice(0, 6));
  let ask = $state(true);
  let typed = $state(false);
  let last = $state("nothing yet");

  // An API that takes its time: the row leaves when it has answered.
  function remove(row: Supplier): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        kept = kept.filter((other) => other.id !== row.id);
        last = row.name;
        resolve();
      }, 700);
    });
  }

  const question = $derived(
    typed
      ? (row: Supplier) => ({
          title: `Delete ${row.name}?`,
          description: "Its orders stay. This cannot be undone.",
          confirmLabel: "Delete supplier",
          confirmPhrase: row.name,
        })
      : ask,
  );

  let lines = $state(budgets);
  let open = $state<Key[]>([]);
  let copied = $state("nothing yet");

  const totalOf = (rows: readonly Budget[]): number =>
    sum(rows.flatMap((row) => Object.values(row.months)));
</script>

<Tile
  title="Rows with a detail"
  description="A detail snippet gives every row a toggle. The detail stands under its row, as wide as what is seen of the table, and stays there while the columns scroll. Several can be open."
>
  <p class="mb-3 font-mono text-ui-sm text-ui-muted" data-test="detail-state">
    expanded {JSON.stringify(expanded)}
  </p>
  <div class="h-96" data-test="detail">
    <Table rows={suppliers.slice(0, 8)} bind:expanded aria-label="Suppliers, with details">
      <Column field="name" label="Name" rowHeader pin="start" width="11rem" />
      <Column field="city" label="City" width="9rem" />
      <Column field="contact" label="Contact" width="14rem" />
      <Column field="orders" label="Orders" align="end" width="8rem" format={asCount} />
      <Column field="revenue" label="Revenue" align="end" width="9rem" format={asMoney} />
      <Column field="note" label="Note" width="24rem" />

      {#snippet detail({ row })}
        <div class="grid gap-2 p-4 text-ui-sm">
          <p class="font-ui-medium">{row.name}, {row.city}</p>
          <p class="text-ui-muted">
            {row.note === "" ? "No note on this supplier." : row.note}
          </p>
          <div><Button size="sm">Write to {row.contact}</Button></div>
        </div>
      {/snippet}
    </Table>
  </div>
</Tile>

<Tile
  title="Rows that can be deleted"
  description="ondelete puts a Delete action on every row. The table asks first, and the question can be the page's own, down to a phrase that has to be typed. The table removes nothing: the row leaves when the rows no longer hold it."
>
  <div class="mb-3 flex flex-wrap items-center gap-4">
    <Switch label="Ask first" bind:checked={ask} disabled={typed} />
    <Switch label="Ask for the name to be typed" bind:checked={typed} />
    <Button
      size="sm"
      onclick={() => {
        kept = suppliers.slice(0, 6);
      }}
    >
      Bring them back
    </Button>
  </div>
  <p class="mb-3 font-mono text-ui-sm text-ui-muted" data-test="deletable-state">
    rows {kept.length} · deleted last: {last}
  </p>
  <div data-test="deletable">
    <Table rows={kept} ondelete={remove} confirmDelete={question} aria-label="Suppliers to delete">
      <Column field="name" label="Name" rowHeader />
      <Column field="city" label="City" />
      <Column field="orders" label="Orders" align="end" format={asCount} />
    </Table>
  </div>
</Tile>

<Tile
  title="Everything at the edges"
  description="The toggles stand at the start and the actions at the end, outside the pinned columns, and all of them stay while the months scroll. The actions here are the page's own beside the table's. In a narrow container the actions scroll with the rest."
>
  <p class="mb-3 font-mono text-ui-sm text-ui-muted" data-test="edges-state">
    rows {lines.length} · copied last: {copied}
  </p>
  <div class="h-80" data-test="edges">
    <Table
      rows={lines}
      bind:expanded={open}
      confirmDelete={false}
      ondelete={(row) => {
        lines = lines.filter((other) => other.id !== row.id);
      }}
      aria-label="Budget, with details and actions"
    >
      <Column field="product" label="Product" pin="start" width="9rem" rowHeader>
        {#snippet summary()}Total{/snippet}
      </Column>
      {#each months as month (month.key)}
        <Column
          field={month.key}
          label={month.label}
          group={month.year}
          width="6rem"
          align="end"
          accessor={(row: Budget) => row.months[month.key]}
          format={asMoney}
        />
      {/each}
      <Column
        field="total"
        label="Total"
        pin="end"
        width="7rem"
        align="end"
        accessor={(row: Budget) => sum(Object.values(row.months))}
        format={asMoney}
      >
        {#snippet summary({ rows })}{asMoney(totalOf(rows))}{/snippet}
      </Column>

      {#snippet detail({ row })}
        <p class="p-4 text-ui-sm text-ui-muted">
          {row.product} has the code {row.code}, and {Object.keys(row.months).length} months of budget.
        </p>
      {/snippet}

      {#snippet actions({ row, defaults })}
        <IconButton
          icon={Copy}
          label="Copy the code"
          onclick={() => {
            copied = row.code;
          }}
        />
        {@render defaults()}
      {/snippet}
    </Table>
  </div>
</Tile>
