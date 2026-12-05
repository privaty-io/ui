<!-- A Select inside a dialog, a popover or a sheet, to see which of the two a key or a press
     closes. -->
<script lang="ts">
  import Dialog from "../dialog/dialog.svelte";
  import Popover from "../popover/popover.svelte";
  import Sheet from "../sheet/sheet.svelte";
  import { Field, fruits } from "./select.fixture.js";

  interface Props {
    within?: "dialog" | "popover" | "sheet";
    searchable?: boolean;
  }

  const { within = "dialog", searchable = false }: Props = $props();

  let open = $state(false);
  let value = $state<string | null>(null);
</script>

{#snippet field()}
  <Field label="Fruit" options={fruits} {searchable} bind:value />
  <button type="button" data-test="last">Last</button>
{/snippet}

<div style:--ui-duration-fast="0s" style:--ui-duration-normal="0s" style:--ui-duration-slow="0s">
  {#if within === "dialog"}
    <Dialog title="Edit" bind:open>
      {#snippet trigger({ props })}
        <button type="button" {...props} data-test="outer">Open</button>
      {/snippet}
      {@render field()}
    </Dialog>
  {:else if within === "sheet"}
    <Sheet title="Edit" bind:open>
      {#snippet trigger({ props })}
        <button type="button" {...props} data-test="outer">Open</button>
      {/snippet}
      {@render field()}
    </Sheet>
  {:else}
    <Popover title="Edit" bind:open>
      {#snippet trigger({ props })}
        <button type="button" {...props} data-test="outer">Open</button>
      {/snippet}
      {@render field()}
    </Popover>
  {/if}
</div>
<output data-test="state">{String(open)} {JSON.stringify(value)}</output>
