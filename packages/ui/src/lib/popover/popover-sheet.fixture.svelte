<!-- A page with a Popover whose content starts with a text field, for its two presentations. -->
<script lang="ts">
  import Button from "../button/button.svelte";
  import Popover from "./popover.svelte";
  import type { PopoverProps } from "./types.js";

  interface Props {
    /** Props of the popover. */
    popover?: Partial<PopoverProps>;
  }

  const { popover = {} }: Props = $props();

  let open = $state(false);
</script>

<div
  style:--ui-duration-fast="0s"
  style:--ui-duration-normal="0s"
  style:--ui-duration-slow="0s"
  class="p-4"
>
  <Popover title="Filters" {...popover} bind:open>
    {#snippet trigger({ props })}
      <Button {...props} data-test="trigger">Filters</Button>
    {/snippet}
    {#snippet children({ close })}
      <input data-test="field" aria-label="Name" />
      <button type="button" data-test="done" onclick={close}>Done</button>
    {/snippet}
  </Popover>
  <button type="button" data-test="beside">Beside</button>
  <output data-test="state">{String(open)}</output>
</div>
