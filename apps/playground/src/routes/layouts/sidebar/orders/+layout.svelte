<script lang="ts">
  import { ListDetailPage, NavItem, NavList } from "@privaty/ui-layouts";
  import type { Snippet } from "svelte";
  import { page } from "$app/state";
  import { orderOf, orders } from "../../orders.js";

  const { children }: { children: Snippet } = $props();

  // By routes: an entry is a link to the route of its order, and what is open is read from
  // the address. A phone that is sent the address of an order gets the order at once.
  const order = $derived(orderOf(page.params.id));
</script>

<!-- SvelteKit takes the focus from what had it as it goes to a page, and puts it on the body.
     Here the focus is the scaffold's to move: it stays in the list on a large screen, and goes
     with the view on a small one. The attribute holds for every link inside. -->
<ListDetailPage
  data-sveltekit-reset="false"
  open={order !== undefined}
  listTitle="Orders"
  detailTitle={order ? `Order ${order.id}` : undefined}
  backHref="/layouts/sidebar/orders"
>
  {#snippet list()}
    <NavList aria-label="Orders">
      {#each orders as { id, customer } (id)}
        <NavItem href={`/layouts/sidebar/orders/${id}`}>{id}, {customer}</NavItem>
      {/each}
    </NavList>
  {/snippet}
  {#snippet detail()}
    {@render children()}
  {/snippet}
</ListDetailPage>
