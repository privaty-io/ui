<script lang="ts">
  import { Badge } from "@privaty/ui";
  import { Page } from "@privaty/ui-layouts";
  import { cheeses } from "../cheeses.js";
</script>

<Page title="Stock" description="A SidebarPage, with a Page in its main area">
  <p class="mb-3 max-w-prose text-ui-muted">
    The sidebar stays while this list scrolls. Its toggle makes it a rail of icons, and the rail
    stays a rail on the other pages of the section. Make the window narrow: the sidebar leaves, a
    bar with a toggle comes, and the toggle opens the sidebar in a drawer.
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
