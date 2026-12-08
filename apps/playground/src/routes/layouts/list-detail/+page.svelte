<script lang="ts">
  import { Button, Switch, Tile } from "@privaty/ui";
  import { ListDetailPage } from "@privaty/ui-layouts";
  import { orders } from "../orders.js";

  // By state: an entry sets which order is chosen, and that one is open.
  let chosen = $state<string>();
  let open = $state(false);
  let own = $state(false);
  let last = $state("nothing yet");
  const order = $derived(orders.find(({ id }) => id === chosen));
</script>

{#snippet none()}
  <p class="max-w-xs text-center text-ui-muted">
    Twelve orders wait. Pick one on the left and it stands here.
  </p>
{/snippet}

<ListDetailPage
  bind:open
  listTitle="Orders"
  detailTitle={order ? `Order ${order.id}` : undefined}
  empty={own ? none : undefined}
  onopenchange={(next, { reason }) => {
    last = `${next ? "opened" : "closed"} by ${reason}`;
  }}
>
  {#snippet list()}
    <div class="flex flex-col gap-0.5">
      {#each orders as { id, customer } (id)}
        <Button
          variant="ghost"
          class="justify-start"
          aria-current={open && chosen === id ? "true" : undefined}
          onclick={() => {
            chosen = id;
            open = true;
          }}
        >
          {id}, {customer}
        </Button>
      {/each}
    </div>
    <div class="mt-3 flex flex-col gap-2 border-t-ui border-ui-line pt-3">
      <Switch bind:checked={own} label="Words of the page's own for nothing chosen" />
      <p class="text-ui-sm break-all text-ui-muted" data-list-detail-state>
        open {open}, last: {last}
      </p>
    </div>
  {/snippet}
  {#snippet detail({ close })}
    {#if order}
      <p class="mb-3 text-ui-muted">{order.customer}, due on {order.due}</p>
      <div class="grid gap-2">
        {#each order.lines as [name, amount] (name)}
          <Tile variant="inset" class="flex items-center justify-between gap-3">
            <span>{name}</span><span class="text-ui-muted">{amount}</span>
          </Tile>
        {/each}
      </div>
      <div class="mt-3 flex gap-2">
        <Button variant="primary" onclick={close}>Mark packed</Button>
      </div>
    {/if}
  {/snippet}
</ListDetailPage>
