<script lang="ts">
  import BarChart from "@lucide/svelte/icons/chart-column";
  import Boxes from "@lucide/svelte/icons/boxes";
  import House from "@lucide/svelte/icons/house";
  import LogOut from "@lucide/svelte/icons/log-out";
  import Package from "@lucide/svelte/icons/package";
  import Settings from "@lucide/svelte/icons/settings";
  import Truck from "@lucide/svelte/icons/truck";
  import Users from "@lucide/svelte/icons/users";
  import { Badge, Tile, toast } from "@privaty/ui";
  import { NavGroup, NavItem, NavList, Page } from "@privaty/ui-layouts";

  // The lists of this page go nowhere: each keeps a path of its own, which a press sets.
  let sidebar = $state("/app/inventory/42");
  let settings = $state("/settings/billing");
  let underlined = $state("/docs/tokens");

  function go(set: (path: string) => void): (event: MouseEvent) => void {
    return (event) => {
      event.preventDefault();
      const link = event.currentTarget;
      if (link instanceof HTMLAnchorElement) set(link.pathname);
    };
  }
  const inSidebar = go((path) => {
    sidebar = path;
  });
  const inSettings = go((path) => {
    settings = path;
  });
  const inDocs = go((path) => {
    underlined = path;
  });

  const areas = ["Profile", "Billing", "Members", "Notifications", "Security", "Integrations"];
  const chapters = ["Tokens", "Recipes", "Density", "Theme switching"];
  const slug = (name: string): string => name.toLowerCase().replaceAll(" ", "-");
</script>

<Page
  title="Navigation"
  description="NavList, NavItem and NavGroup. The header of this frame is one as well."
>
  <div class="grid grid-cols-3 items-start gap-ui-gutter max-ui-compact:grid-cols-1">
    <Tile title="In a sidebar" description={`The page is ${sidebar}`} variant="inset">
      <!-- A sidebar gives its list a height, and the list scrolls inside it. -->
      <div class="flex h-80 flex-col">
        <NavList aria-label="Back office" currentPath={sidebar}>
          <NavItem href="/app" match="exact" icon={House} onclick={inSidebar}>Overview</NavItem>
          <NavItem href="/app/inventory" icon={Boxes} onclick={inSidebar}>Inventory</NavItem>
          <NavItem href="/app/orders" icon={Package} onclick={inSidebar}>
            Orders
            {#snippet trailing()}<Badge tone="info">12</Badge>{/snippet}
          </NavItem>
          <NavItem href="/app/deliveries" icon={Truck} onclick={inSidebar}>
            Deliveries from the dairies of the Jura and of Savoie
          </NavItem>
          <NavGroup label="Reports">
            <NavItem href="/app/reports/monthly" icon={BarChart} onclick={inSidebar}>
              Monthly
            </NavItem>
            <NavItem href="/app/reports/yearly" icon={BarChart} onclick={inSidebar} disabled>
              Yearly
            </NavItem>
          </NavGroup>
          <NavGroup label="Admin">
            <NavItem href="/app/users" icon={Users} onclick={inSidebar}>Users</NavItem>
            <NavItem href="/app/settings" icon={Settings} onclick={inSidebar}>Settings</NavItem>
            <NavItem icon={LogOut} onclick={() => toast("Signed out")}>Sign out</NavItem>
          </NavGroup>
        </NavList>
      </div>
    </Tile>

    <Tile title="Underlined, in a column" description={`The page is ${underlined}`} variant="inset">
      <NavList aria-label="Documentation" variant="underline" currentPath={underlined}>
        {#each chapters as chapter (chapter)}
          <NavItem href={`/docs/${slug(chapter)}`} onclick={inDocs}>{chapter}</NavItem>
        {/each}
      </NavList>
    </Tile>

    <Tile title="Sizes" description="The height of the items" variant="inset">
      <div class="grid gap-3">
        {#each ["sm", "md", "lg"] as const as size (size)}
          <NavList aria-label={`Size ${size}`} {size} orientation="horizontal" currentPath="/a">
            <NavItem href="/a" onclick={inDocs} icon={House}>Small</NavItem>
            <NavItem href="/b" onclick={inDocs}>Medium</NavItem>
            <NavItem href="/c" onclick={inDocs}>Large</NavItem>
          </NavList>
        {/each}
      </div>
    </Tile>
  </div>

  <Tile
    title="Across the top of a page"
    description={`Underlined, in a row. The page is ${settings}. Drag the corner to make it narrow.`}
    variant="inset"
    class="mt-(--ui-gutter)"
  >
    <div class="max-w-full resize-x overflow-auto" style:width="34rem">
      <NavList
        aria-label="Settings"
        orientation="horizontal"
        variant="underline"
        currentPath={settings}
      >
        {#each areas as area (area)}
          <NavItem href={`/settings/${slug(area)}`} onclick={inSettings}>{area}</NavItem>
        {/each}
      </NavList>
    </div>
  </Tile>
</Page>
