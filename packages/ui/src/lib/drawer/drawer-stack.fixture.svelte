<!-- A dialog with a drawer in it, and a dialog in the drawer. The outer one also has a button
     with a tooltip. -->
<script lang="ts">
  import Button from "../button/button.svelte";
  import Dialog from "../dialog/dialog.svelte";
  import { tooltip } from "../tooltip/tooltip.js";
  import Drawer from "./drawer.svelte";

  let outer = $state(false);
  let middle = $state(false);
  let inner = $state(false);
</script>

<div
  style:--ui-duration-fast="0s"
  style:--ui-duration-normal="0s"
  style:--ui-duration-slow="0s"
  class="p-4"
>
  <Dialog title="Outer" bind:open={outer}>
    {#snippet trigger({ props })}
      <Button {...props} data-test="outer-trigger">Outer</Button>
    {/snippet}
    <input data-test="outer-first" aria-label="Name" />
    <button type="button" data-test="hinted" {@attach tooltip("A hint", { openDelay: 0 })}>
      Hinted
    </button>
    <Drawer title="Middle" bind:open={middle}>
      {#snippet trigger({ props })}
        <Button {...props} data-test="middle-trigger">Middle</Button>
      {/snippet}
      <Dialog title="Inner" size="sm" bind:open={inner}>
        {#snippet trigger({ props })}
          <Button {...props} data-test="inner-trigger">Inner</Button>
        {/snippet}
        <button type="button" data-test="inner-button">Inside</button>
      </Dialog>
    </Drawer>
  </Dialog>
  <output data-test="state">{String(outer)} {String(middle)} {String(inner)}</output>
</div>
