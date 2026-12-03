<!-- A trigger with room on every side, or in the corner of the page, and its tooltip. -->
<script lang="ts">
  import type { Placement } from "../types.js";
  import Tooltip from "./tooltip.svelte";

  interface Props {
    placement?: Placement;
    /** The trigger stands in the top left corner of the page. */
    cornered?: boolean;
    /** The page is taller than the viewport. */
    tall?: boolean;
    content?: string;
  }

  const {
    placement = "top",
    cornered = false,
    tall = false,
    content = "Saves the page",
  }: Props = $props();
</script>

<div
  style:--ui-duration-fast="0s"
  style:padding={cornered ? "0" : "300px 400px"}
  style:height={tall ? "2000px" : undefined}
>
  <Tooltip {placement} openDelay={0} closeDelay={0}>
    {#snippet trigger({ props })}
      <button {...props} type="button" data-test="trigger" style="width: 120px; height: 32px">
        Save
      </button>
    {/snippet}
    {content}
  </Tooltip>
</div>
