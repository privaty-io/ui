<script lang="ts">
  import { Badge, Switch } from "@privaty/ui";
  import { PageHeader, SidebarPage, SidebarToggle } from "@privaty/ui-layouts";
  import { cheeses } from "../cheeses.js";

  let collapsed = $state(false);
  let open = $state(false);
  let fixed = $state(false);
  let last = $state("nothing yet");
</script>

<!-- A sidebar on the right, with no bar on a small screen: the toggle is the page's own, in
     its header, and the main area is the page's tile. -->
<SidebarPage
  side="right"
  compactBar={false}
  collapsible={!fixed}
  bind:collapsed
  bind:open
  oncollapsedchange={(next) => {
    last = next ? "collapsed by the user" : "expanded by the user";
  }}
  onopenchange={(next, { reason }) => {
    last = `${next ? "opened" : "closed"} by ${reason}`;
  }}
>
  {#snippet sidebar({ collapsed: rail, inDrawer, close })}
    {#if rail}
      <Badge class="self-center">{cheeses.length}</Badge>
    {:else}
      <p class="px-2 text-ui-sm font-ui-medium">Low in stock</p>
      <ul class="min-h-0 flex-1 overflow-y-auto px-2 text-ui-sm">
        {#each cheeses.filter((cheese) => cheese.stock < 10) as { name, stock } (name)}
          <li class="flex justify-between gap-3 py-1"><span>{name}</span><span>{stock}</span></li>
        {/each}
      </ul>
      {#if inDrawer}
        <button type="button" class="px-2 text-start text-ui-sm underline" onclick={close}>
          Back to the page
        </button>
      {/if}
    {/if}
  {/snippet}

  <PageHeader title="Aside" description="A sidebar on the right, and a toggle of the page's own">
    {#snippet actions()}<SidebarToggle variant="secondary" />{/snippet}
  </PageHeader>
  <p class="mb-3 max-w-prose text-ui-muted">
    The toggle in this header collapses the sidebar on a large screen, and opens it in a drawer from
    the right on a small one. The sidebar's own toggle does the first as well, and the two say the
    same.
  </p>
  <div class="flex flex-col items-start gap-3">
    <Switch bind:checked={fixed} label="A sidebar that is never a rail" />
    <p class="text-ui-sm break-all text-ui-muted" data-aside-state>
      collapsed {collapsed}, open {open}, last: {last}
    </p>
  </div>
</SidebarPage>
