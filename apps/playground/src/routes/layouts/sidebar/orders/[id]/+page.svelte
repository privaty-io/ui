<script lang="ts">
  import { Button, Tile } from "@privaty/ui";
  import { page } from "$app/state";
  import { orderOf } from "../../../orders.js";

  const order = $derived(orderOf(page.params.id));
</script>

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
    <Button variant="primary">Mark packed</Button>
    <Button>Print label</Button>
  </div>
{/if}
