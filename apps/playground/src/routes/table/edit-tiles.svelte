<!-- The tiles of the table's page whose rows are written: added, and edited in their place. -->
<script lang="ts">
  import { page } from "$app/state";
  import { NumberInput, Select, Switch, TextInput, Tile } from "@privaty/ui";
  import {
    Column,
    Table,
    type TableEditing,
    type TableEditorValues,
    type TableUpdateDetail,
  } from "@privaty/ui-tables";
  import {
    asCount,
    asMoney,
    budgets,
    cities,
    months,
    sum,
    suppliers,
    type Budget,
    type Supplier,
  } from "./data.js";
  import { monthsOf, statusOptions, supplierOf, supplierRules } from "./edits.js";

  let list = $state(suppliers.slice(0, 5));
  // `/table?edit=2` starts with the editor of that row open and `?edit=new` with the row for
  // a new one, as a page does that keeps its editor in its address. The server writes it.
  function asked(): TableEditing {
    const edit = page.url.searchParams.get("edit");
    if (edit === null) return null;
    return edit === "new" ? { mode: "create" } : { mode: "edit", key: Number(edit) };
  }
  let editing = $state<TableEditing>(asked());
  let floating = $state(true);
  let refused = $state(false);
  let sent = $state("nothing yet");
  let last = suppliers.length;

  // An API that takes its time, and says no while it is told to.
  function api(change: () => void): Promise<void> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (refused) {
          reject(new Error("The API said no"));
          return;
        }
        change();
        resolve();
      }, 600);
    });
  }

  function create(values: TableEditorValues): Promise<void> {
    return api(() => {
      last += 1;
      const added = { id: last, contact: "", revenue: 0, note: "", ...supplierOf(values) };
      list = [...list, added];
      sent = JSON.stringify(values);
    });
  }

  function update(values: TableEditorValues, { row }: TableUpdateDetail<Supplier>): Promise<void> {
    return api(() => {
      const changed = { ...row, ...supplierOf(values) };
      list = list.map((held) => (held.id === row.id ? changed : held));
      sent = JSON.stringify(values);
    });
  }

  const shown = months.slice(0, 8);
  let lines = $state(budgets);
  let budgeted = $state("nothing yet");

  function budget(values: TableEditorValues, { row }: TableUpdateDetail<Budget>): void {
    const product = typeof values.product === "string" ? values.product : row.product;
    const changed = { ...row, product, months: { ...row.months, ...monthsOf(values) } };
    lines = lines.map((held) => (held.id === row.id ? changed : held));
    budgeted = JSON.stringify(values);
  }
</script>

<Tile
  title="Rows that can be added and edited"
  description="oncreate puts an Add action in the header of the actions, and onupdate an Edit action on every row. A column says what its editor is, and the table wires it to a form of its own. One editor is open at a time. The API here takes a moment, and refuses while it is told to."
>
  <div class="mb-3 flex flex-wrap items-center gap-4">
    <Switch label="Labels in the controls" bind:checked={floating} />
    <Switch label="The API refuses" bind:checked={refused} />
  </div>
  <p class="mb-3 font-mono text-ui-sm break-all text-ui-muted" data-test="editable-state">
    editing {JSON.stringify(editing)} · sent last: {sent}
  </p>
  <div data-test="editable">
    <Table
      rows={list}
      bind:editing
      oncreate={create}
      onupdate={update}
      ondelete={(row) => {
        list = list.filter((held) => held.id !== row.id);
      }}
      editorSchema={supplierRules}
      editorLabelPlacement={floating ? "floating" : "hidden"}
      aria-label="Suppliers to edit"
    >
      <Column field="name" label="Name" rowHeader required createValue="" width="13rem">
        {#snippet editor({ wire })}<TextInput {...wire.field()} />{/snippet}
      </Column>
      <Column field="city" label="City" required createValue="Aarhus" width="10rem">
        {#snippet editor({ wire })}<Select {...wire.field()} options={cities} />{/snippet}
      </Column>
      <Column field="status" label="Status" createValue="new" width="9rem">
        {#snippet editor({ wire })}<Select {...wire.field()} options={statusOptions} />{/snippet}
      </Column>
      <Column
        field="orders"
        label="Orders"
        align="end"
        createValue={0}
        width="8rem"
        format={asCount}
      >
        {#snippet editor({ wire })}<NumberInput {...wire.number()} min={0} />{/snippet}
      </Column>
      <Column field="revenue" label="Revenue" align="end" format={asMoney} />
    </Table>
  </div>
</Tile>

<Tile
  title="A budget, edited by the month"
  description="Each month is a column with an editor of its own, and all of them are entries of one list: the table numbers them and sends the key of each beside its value. The labels are hidden here, so the row keeps its height, and the actions of the row that is edited stay in reach while the months scroll."
>
  <p class="mb-3 font-mono text-ui-sm break-all text-ui-muted" data-test="budget-state">
    sent last: {budgeted}
  </p>
  <div class="h-80" data-test="budget">
    <Table rows={lines} onupdate={budget} editorLabelPlacement="hidden" aria-label="Budget to edit">
      <Column field="product" label="Product" pin="start" width="10rem" rowHeader required>
        {#snippet editor({ wire })}<TextInput {...wire.field()} />{/snippet}
        {#snippet summary()}Total{/snippet}
      </Column>
      {#each shown as month (month.key)}
        <Column
          field={month.key}
          label={month.label}
          group={month.year}
          width="8rem"
          align="end"
          accessor={(row: Budget) => row.months[month.key]}
          format={asMoney}
          editorGroup={{ field: "months", key: month.key }}
        >
          {#snippet editor({ wire })}
            <NumberInput {...wire.number()} min={0} steppers={false} />
          {/snippet}
          {#snippet summary({ rows })}
            {asMoney(sum(rows.map((row) => row.months[month.key] ?? 0)))}
          {/snippet}
        </Column>
      {/each}
    </Table>
  </div>
</Tile>
