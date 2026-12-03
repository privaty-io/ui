<!-- A page with a Drawer and its trigger. -->
<script lang="ts">
  import Button from "../button/button.svelte";
  import Drawer from "./drawer.svelte";
  import type { DrawerProps } from "./types.js";

  interface Props {
    /** Props of the drawer. */
    drawer?: Partial<DrawerProps>;
    long?: boolean;
    duration?: string;
  }

  const { drawer = {}, long = false, duration = "0s" }: Props = $props();

  let open = $state(false);

  export function set(next: boolean): void {
    open = next;
  }
</script>

<div style:--ui-duration-slow={duration} style:--ui-duration-normal={duration} class="p-4">
  <Drawer title="Filters" {...drawer} bind:open>
    {#snippet trigger({ props })}
      <Button {...props} data-test="trigger">Filters</Button>
    {/snippet}
    {#snippet children({ close })}
      <input data-test="first" aria-label="Name" />
      {#if long}<div style="height: 3000px; width: 3000px">Long</div>{/if}
      <button type="button" data-test="done" onclick={close}>Done</button>
    {/snippet}
    {#snippet footer()}
      <button type="button" data-test="apply">Apply</button>
    {/snippet}
  </Drawer>
  <output data-test="state">{String(open)}</output>
</div>
