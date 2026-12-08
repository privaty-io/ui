<!-- The tile of the table's page whose editors save with the framework's own remote form. -->
<script lang="ts">
  import {
    Button,
    Checkbox,
    DateRangePicker,
    MultiSelect,
    NumberInput,
    TextInput,
    Tile,
  } from "@privaty/ui";
  import { HiddenInput } from "@privaty/ui-forms";
  import { remoteForm } from "@privaty/ui-forms/sveltekit";
  import { Column, Table, type TableEditing } from "@privaty/ui-tables";
  import { asMoney } from "./data.js";
  import { createProduct, listProducts, startOver, updateProduct } from "./product.remote.js";
  import { productRules, tagNames, type Product } from "./product.js";

  const products = listProducts();
  let editing = $state<TableEditing>(null);

  const season = (row: Product): { start: string | null; end: string | null } => ({
    start: row.from,
    end: row.to,
  });
  const asSeason = (value: unknown): string => {
    const { start, end } = value as ReturnType<typeof season>;
    return start === null || end === null ? "All year" : `${start} to ${end}`;
  };
</script>

<Tile
  title="A remote form for each editor"
  description="editorForm hands the table a form the page made, here SvelteKit's remote form: one for a new product and one for each row. It sends what its element holds, so the row's id is a hidden input of the page's, and the server's answer brings the rows back. The server refuses a name another product has, and a price over 500."
>
  <div class="mb-3 flex items-center justify-between gap-3">
    <p class="min-w-0 font-mono text-ui-sm break-all text-ui-muted" data-test="remote-state">
      editing {JSON.stringify(editing)} · products {products.current?.length ?? "…"}
    </p>
    <Button size="sm" variant="ghost" class="shrink-0" onclick={() => startOver()}>
      Start over
    </Button>
  </div>
  <div data-test="remote">
    <Table
      rows={products.current ?? []}
      loading={products.loading}
      bind:editing
      editorForm={(row) =>
        remoteForm(row ? updateProduct.for(row.id) : createProduct, { schema: productRules })}
      aria-label="Products to edit"
    >
      <Column field="name" label="Name" rowHeader required createValue="" width="13rem">
        {#snippet editor({ wire })}<TextInput {...wire.field()} />{/snippet}
      </Column>
      <Column field="price" label="Price" align="end" width="9rem" format={asMoney}>
        {#snippet editor({ wire })}<NumberInput {...wire.number()} />{/snippet}
      </Column>
      <Column
        field="stocked"
        label="In stock"
        createValue={true}
        width="8rem"
        format={(value) => (value === true ? "Yes" : "No")}
      >
        {#snippet editor({ wire })}<Checkbox {...wire.checked()} />{/snippet}
      </Column>
      <Column
        field="tags"
        label="Tags"
        createValue={[]}
        width="15rem"
        format={(value) => (Array.isArray(value) ? value.join(", ") : "")}
      >
        {#snippet editor({ wire })}<MultiSelect {...wire.list()} options={tagNames} />{/snippet}
      </Column>
      <Column
        field="season"
        label="Season"
        accessor={season}
        format={asSeason}
        editField="from"
        editEndField="to"
        width="22rem"
      >
        {#snippet editor({ wire })}<DateRangePicker {...wire.range()} />{/snippet}
      </Column>

      {#snippet formContent({ row })}
        {#if row}<HiddenInput name="id" value={row.id} />{/if}
      {/snippet}
    </Table>
  </div>
</Tile>
