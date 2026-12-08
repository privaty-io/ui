<script lang="ts">
  import { Badge, Button, Link, Switch, Tile } from "@privaty/ui";
  import { Column, Table } from "@privaty/ui-tables";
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
  import EditTiles from "./edit-tiles.svelte";
  import OrderTiles from "./order-tiles.svelte";
  import RemoteTile from "./remote-tile.svelte";
  import RowTiles from "./row-tiles.svelte";

  const tones = { active: "positive", paused: "warning", new: "info" } as const;

  let loading = $state(false);
  let none = $state(false);
  let filtered = $state(false);
  let wide = $state(true);

  // A rows source: what a page builds around its API client. Nothing until the first load ends.
  let current = $state<Supplier[] | undefined>();
  let busy = $state(true);
  const source = {
    get current() {
      return current;
    },
    get loading() {
      return busy;
    },
  };

  function load(): void {
    busy = true;
    setTimeout(() => {
      current = suppliers.slice(0, 6);
      busy = false;
    }, 1200);
  }

  $effect(load);

  const totalOf = (rows: readonly Budget[]): number =>
    sum(rows.flatMap((row) => Object.values(row.months)));
</script>

<h1 class="sr-only">Table</h1>

<Tile
  title="In a box with a height"
  description="The table fills its container and scrolls its rows inside: the header and the summary stay. Contact and Note have a width, and clip what is longer; a clipped cell is a tab stop that shows the full text."
>
  <h2 id="suppliers-heading" class="sr-only">Suppliers</h2>
  <div class="h-96" data-test="tall">
    <Table rows={suppliers} aria-labelledby="suppliers-heading">
      <Column field="name" label="Name" rowHeader />
      <Column field="city" label="City" />
      <Column field="contact" label="Contact" width="11rem" />
      <Column field="status" label="Status">
        {#snippet cell({ row }: { row: Supplier })}
          <Badge tone={tones[row.status]}>{row.status}</Badge>
        {/snippet}
      </Column>
      <Column field="orders" label="Orders" align="end" format={asCount}>
        {#snippet summary({ rows }: { rows: readonly Supplier[] })}
          {asCount(sum(rows.map((row) => row.orders)))}
        {/snippet}
      </Column>
      <Column field="revenue" label="Revenue" align="end" format={asMoney}>
        {#snippet summary({ rows }: { rows: readonly Supplier[] })}
          {asMoney(sum(rows.map((row) => row.revenue)))}
        {/snippet}
      </Column>
      <Column field="note" label="Note" width="16rem" />
    </Table>
  </div>
</Tile>

<Tile
  title="As tall as its rows"
  description="In a container without a height the table grows with its rows, and the page scrolls. A row header can hold a link: that is how a row leads somewhere."
>
  <div data-test="short">
    <Table rows={suppliers.slice(0, 4)} aria-label="The first suppliers">
      <Column field="name" label="Name" rowHeader>
        {#snippet cell({ row }: { row: Supplier })}
          <Link href={`#supplier-${String(row.id)}`}>{row.name}</Link>
        {/snippet}
      </Column>
      <Column field="city" label="City" />
      <Column field="orders" label="Orders" align="end" />
      <Column field="revenue" label="Revenue" align="end" format={asMoney} />
    </Table>
  </div>
</Tile>

<Tile
  title="Pinned columns and group headers"
  description="Product and Code stay at the start and Total at the end while the months scroll; a year stays in view for as long as one of its months is. The table starts at January 2028. In a container narrower than the compact width only the first pinned column stays: switch the box to narrow."
>
  <div class="mb-3">
    <Switch label="Wide box" bind:checked={wide} />
  </div>
  <div class={wide ? "h-80" : "h-80 max-w-sm"} data-test="pinned">
    <Table rows={budgets} initialColumn="2028-01" aria-label="Budget by month">
      <Column field="product" label="Product" pin="start" width="9rem" rowHeader />
      <Column field="code" label="Code" pin="start" width="5rem" />
      {#each months as month (month.key)}
        <Column
          field={month.key}
          label={month.label}
          group={month.year}
          align="end"
          accessor={(row: Budget) => row.months[month.key]}
          format={asCount}
        >
          {#snippet summary({ rows }: { rows: readonly Budget[] })}
            {asCount(sum(rows.map((row) => row.months[month.key] ?? 0)))}
          {/snippet}
        </Column>
      {/each}
      <Column
        field="total"
        label="Total"
        pin="end"
        width="6rem"
        align="end"
        accessor={(row: Budget) => sum(Object.values(row.months))}
        format={asCount}
      >
        {#snippet summary({ rows }: { rows: readonly Budget[] })}
          {asCount(totalOf(rows))}
        {/snippet}
      </Column>
    </Table>
  </div>
</Tile>

<Tile
  title="Loading and empty"
  description="While rows load, the ones that were there stay under a veil and take no input. A table without rows says so, and says it differently when the rows are what a filter left."
>
  <div class="mb-3 flex flex-wrap gap-4">
    <Switch label="Loading" bind:checked={loading} />
    <Switch label="No rows" bind:checked={none} />
    <Switch label="Filtered" bind:checked={filtered} />
  </div>
  <div class="h-64" data-test="states">
    <Table
      rows={none ? [] : suppliers.slice(0, 5)}
      {loading}
      {filtered}
      aria-label="Suppliers, with states"
    >
      <Column field="name" label="Name" rowHeader />
      <Column field="city" label="City" />
      <Column field="orders" label="Orders" align="end" />
    </Table>
  </div>
</Tile>

<Tile
  title="From a rows source"
  description="Rows that arrive later: the table shows its header and the loading state until the first load ends, and keeps the rows under the veil while they load again."
>
  <div class="mb-3">
    <Button onclick={load}>Load again</Button>
  </div>
  <div data-test="source">
    <Table rows={source} aria-label="Suppliers, from a source">
      <Column field="name" label="Name" rowHeader />
      <Column field="city" label="City" />
      <Column field="revenue" label="Revenue" align="end" format={asMoney} />
    </Table>
  </div>
</Tile>

<Tile
  title="Compact, with an empty state of its own"
  description="The density prop sets the density of the table and of everything in it. The empty snippet replaces what an empty table says."
>
  <div class="grid gap-4 md:grid-cols-2">
    <div data-test="compact">
      <Table rows={suppliers.slice(0, 5)} density="compact" aria-label="Suppliers, compact">
        <Column field="name" label="Name" rowHeader />
        <Column field="city" label="City" />
        <Column field="orders" label="Orders" align="end" />
      </Table>
    </div>
    <div data-test="own-empty">
      <Table rows={[]} aria-label="Suppliers, none yet">
        <Column field="name" label="Name" />
        <Column field="city" label="City" />
        {#snippet empty()}
          <div class="grid justify-items-center gap-2 p-6 text-ui-sm text-ui-muted">
            <p>No suppliers yet.</p>
            <Button size="sm">Add a supplier</Button>
          </div>
        {/snippet}
      </Table>
    </div>
  </div>
</Tile>

<OrderTiles />
<RowTiles />
<EditTiles />
<RemoteTile />
