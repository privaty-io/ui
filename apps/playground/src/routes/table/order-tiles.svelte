<!-- The tiles of the table's page that sort and page: by the table, by an API that is made up
     here, and from a controller. -->
<script lang="ts">
  import { Button, Switch, Tile } from "@privaty/ui";
  import { Column, Table, TableController, type TableSortTerm } from "@privaty/ui-tables";
  import { asCount, asMoney, budgets, months, suppliers, type Supplier } from "./data.js";

  let sort = $state<readonly TableSortTerm[]>([{ field: "name", direction: "asc" }]);
  let page = $state(1);
  let pageSize = $state(5);

  // An API that sorts and pages, and takes its time: it answers the last thing it was asked.
  const query = $state({ sort: [] as readonly TableSortTerm[], page: 1, pageSize: 5 });
  let served = $state<Supplier[]>(suppliers.slice(0, 5));
  let fetching = $state(false);
  let asked = 0;

  function answer(terms: readonly TableSortTerm[], at: number, size: number): Supplier[] {
    const term = terms.at(0);
    const by = (row: Supplier): unknown => Reflect.get(row, term?.field ?? "");
    const rows = term
      ? suppliers.toSorted((a, b) => {
          const [one, other] = term.direction === "asc" ? [by(a), by(b)] : [by(b), by(a)];
          return typeof one === "number" && typeof other === "number"
            ? one - other
            : String(one).localeCompare(String(other), "en");
        })
      : suppliers;
    return rows.slice((at - 1) * size, at * size);
  }

  $effect(() => {
    const { sort: terms, page: at, pageSize: size } = query;
    asked += 1;
    const mine = asked;
    fetching = true;
    setTimeout(() => {
      if (mine !== asked) return;
      served = answer(terms, at, size);
      fetching = false;
    }, 600);
  });

  const controller = new TableController({ pageSize: 4 });
  let shown = $state(true);
</script>

<Tile
  title="Sorted and paged by the table"
  description="The table holds every row. A header orders them, ascending, then descending, then not at all, and the bar under the table shows them a page at a time. A new order starts at the first page; a new page size keeps the first row on screen."
>
  <p class="mb-3 font-mono text-ui-sm text-ui-muted" data-test="sorted-state">
    sort {JSON.stringify(sort)} · page {page} · size {pageSize}
  </p>
  <div class="h-80" data-test="sorted">
    <Table
      rows={suppliers}
      paginated
      pageSizeOptions={[5, 10, 25]}
      bind:sort
      bind:page
      bind:pageSize
      aria-label="Suppliers, sorted"
    >
      <Column field="name" label="Name" rowHeader sortable />
      <Column field="city" label="City" sortable />
      <Column field="contact" label="Contact" width="11rem" sortable />
      <Column field="orders" label="Orders" align="end" format={asCount} sortable />
      <Column field="revenue" label="Revenue" align="end" format={asMoney} sortable />
    </Table>
  </div>
</Tile>

<Tile
  title="Sorted and paged elsewhere"
  description="Under external processing the table shows the rows as they are given and only reports what was asked for. Here an API that takes its time answers with the rows of the order and the page, and the table is loading meanwhile."
>
  <div data-test="external">
    <Table
      rows={served}
      processing="external"
      total={suppliers.length}
      loading={fetching}
      paginated
      bind:sort={query.sort}
      bind:page={query.page}
      bind:pageSize={query.pageSize}
      aria-label="Suppliers, from an API"
    >
      <Column field="name" label="Name" rowHeader sortable />
      <Column field="city" label="City" sortable />
      <Column field="orders" label="Orders" align="end" format={asCount} sortable />
    </Table>
  </div>
</Tile>

<Tile
  title="With a controller"
  description="A controller holds the table's state outside it: the buttons write there, and the table follows. The state is still there when the table has gone and come back. It also scrolls the table to a column."
>
  <div class="mb-3 flex flex-wrap items-center gap-2">
    <Button
      size="sm"
      onclick={() => {
        controller.sort = [{ field: "product", direction: "desc" }];
      }}
    >
      Sort by product, descending
    </Button>
    <Button
      size="sm"
      onclick={() => {
        controller.page = 2;
      }}
    >
      Go to page 2
    </Button>
    <Button
      size="sm"
      onclick={() => {
        controller.scrollToColumn("2028-06", { behavior: "smooth" });
      }}
    >
      Scroll to June 2028
    </Button>
    <Switch label="Show the table" bind:checked={shown} />
  </div>
  <p class="mb-3 font-mono text-ui-sm text-ui-muted" data-test="controller-state">
    sort {JSON.stringify(controller.sort)} · page {controller.page} · attached {controller.attached}
  </p>
  <div class="h-72" data-test="controller">
    {#if shown}
      <Table rows={budgets} {controller} paginated aria-label="Budget, with a controller">
        <Column field="product" label="Product" pin="start" width="9rem" rowHeader sortable />
        {#each months as month (month.key)}
          <Column
            field={month.key}
            label={month.label}
            group={month.year}
            width="6rem"
            align="end"
            accessor={(row: (typeof budgets)[number]) => row.months[month.key]}
            format={asMoney}
            sortable
          />
        {/each}
      </Table>
    {/if}
  </div>
</Tile>
