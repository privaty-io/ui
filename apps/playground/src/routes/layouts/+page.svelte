<script lang="ts">
  import { Badge, Button } from "@privaty/ui";
  import { Page } from "@privaty/ui-layouts";
  import Plus from "@lucide/svelte/icons/plus";
  import { cheeses } from "./cheeses.js";
</script>

<Page title="Inventory" description="Everything in the cellar">
  {#snippet actions()}
    <Button variant="primary" icon={Plus}>Add item</Button>
  {/snippet}

  <p class="mb-3 max-w-prose text-ui-muted">
    This is a <code>Frame</code> with a <code>Header</code>, a <code>Page</code> and a
    <code>Footer</code>. The page is pinned to the room the bars leave, and its content scrolls
    inside it: scroll this list and the bars stay where they are.
  </p>
  <ul>
    {#each cheeses as { name, origin, stock } (name)}
      <li class="flex items-center gap-3 border-b-ui border-ui-line py-2 last:border-b-0">
        <span class="min-w-0 flex-1 truncate">{name}</span>
        <span class="text-ui-sm text-ui-muted max-ui-compact:hidden">{origin}</span>
        <Badge tone={stock < 10 ? "warning" : "neutral"}>{stock}</Badge>
      </li>
    {/each}
  </ul>
</Page>
