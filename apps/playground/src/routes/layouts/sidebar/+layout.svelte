<script lang="ts">
  import ClipboardList from "@lucide/svelte/icons/clipboard-list";
  import LogOut from "@lucide/svelte/icons/log-out";
  import Package from "@lucide/svelte/icons/package";
  import Truck from "@lucide/svelte/icons/truck";
  import { Badge, toast } from "@privaty/ui";
  import { NavGroup, NavItem, NavList, SidebarPage } from "@privaty/ui-layouts";
  import type { Snippet } from "svelte";
  import { orders } from "../orders.js";

  const { children }: { children: Snippet } = $props();

  // State of the layout: the rail stays a rail from one page of the section to the next.
  let collapsed = $state(false);
</script>

<!-- A section with a sidebar. Its main area is `bare`: each page below is a scaffold itself,
     a `Page` or a `ListDetailPage`, and brings the main landmark. -->
<SidebarPage bare bind:collapsed>
  {#snippet sidebar({ collapsed: rail, inDrawer })}
    {#if !rail}
      <p class="px-2 text-ui-sm font-ui-medium" data-sidebar-state>
        The cellar{inDrawer ? ", in a drawer" : ""}
      </p>
    {/if}
    <NavList aria-label="Cellar">
      <NavItem href="/layouts/sidebar" match="exact" icon={Package}>Stock</NavItem>
      <NavItem href="/layouts/sidebar/orders" icon={ClipboardList}>
        Orders
        {#snippet trailing()}<Badge tone="info">{orders.length}</Badge>{/snippet}
      </NavItem>
      <NavGroup label="Admin">
        <NavItem href="/layouts/sidebar/suppliers" icon={Truck}>Suppliers</NavItem>
        <NavItem icon={LogOut} onclick={() => toast("Signed out")}>Sign out</NavItem>
      </NavGroup>
    </NavList>
    {#if !rail}<p class="px-2 text-ui-sm text-ui-muted">Signed in as Odile</p>{/if}
  {/snippet}
  {#snippet bar()}<span class="text-ui-sm font-ui-medium">The cellar</span>{/snippet}

  {@render children()}
</SidebarPage>
