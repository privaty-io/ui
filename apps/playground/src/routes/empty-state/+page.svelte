<script lang="ts">
  import { Button, EmptyState, Link, type Size, Tile } from "@privaty/ui";
  import Truck from "@lucide/svelte/icons/truck";
  import Plus from "@lucide/svelte/icons/plus";
  import SearchX from "@lucide/svelte/icons/search-x";

  const sizes: Size[] = ["sm", "md", "lg"];
</script>

<h1 class="sr-only">EmptyState</h1>

<Tile title="Suppliers">
  <EmptyState
    icon={Truck}
    title="No suppliers yet"
    description="Suppliers you add show up here. You can also import them from a spreadsheet."
  >
    {#snippet actions()}
      <Button variant="primary" icon={Plus}>Add supplier</Button>
      <Link href="/empty-state" variant="ghost">Import</Link>
    {/snippet}
  </EmptyState>
</Tile>

<div class="grid gap-ui-gutter lg:grid-cols-3">
  {#each sizes as size (size)}
    <Tile title="Size {size}">
      <EmptyState
        {size}
        icon={SearchX}
        title="No matches"
        description="Nothing matches the filters you have set."
      >
        {#snippet actions()}
          <Button variant="ghost">Clear filters</Button>
        {/snippet}
      </EmptyState>
    </Tile>
  {/each}
</div>

<Tile title="Title only, with extra content">
  <EmptyState title="Nothing to review">
    <p class="text-ui-sm text-ui-muted">
      Extra content sits between the description and the actions.
    </p>
  </EmptyState>
</Tile>
