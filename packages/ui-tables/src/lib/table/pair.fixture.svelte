<script lang="ts">
  import Column from "../column/column.svelte";
  import type { TableController } from "../controller/controller.svelte.js";
  import type { Person } from "./table.fixture.js";
  import Table from "./table.svelte";

  // Two tables with one controller, which drives the first of them.
  const { controller, rows }: { controller: TableController; rows: Person[] } = $props();
</script>

{#each ["One", "Two"] as name (name)}
  <Table {rows} {controller} paginated aria-label={name}>
    <Column field="name" label="Name" />
  </Table>
{/each}
