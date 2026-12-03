<!-- Both forms of the tooltip on one page: the component on the first button, the attachment
     on the second, and the attachment on the trigger of a popover. -->
<script lang="ts">
  import Button from "../button/button.svelte";
  import Popover from "../popover/popover.svelte";
  import { tooltip } from "./tooltip.js";
  import Tooltip from "./tooltip.svelte";
  import type { TooltipOptions, TooltipProps } from "./types.js";

  interface Props {
    /** Props of the component form. */
    hint?: Partial<TooltipProps>;
    /** The attachment form: its text and its options. */
    text?: string | null;
    options?: TooltipOptions;
    /** The first trigger is in the page. */
    triggered?: boolean;
    /** The first trigger is disabled. */
    off?: boolean;
  }

  const {
    hint = {},
    text = "Copy link",
    options = { openDelay: 0, closeDelay: 0 },
    triggered = true,
    off = false,
  }: Props = $props();

  let open = $state(false);

  export function set(next: boolean): void {
    open = next;
  }
</script>

<div class="flex gap-6 px-8 py-24">
  <button type="button" data-test="before">Before</button>
  <Tooltip openDelay={0} closeDelay={0} {...hint} bind:open>
    {#snippet trigger({ props })}
      {#if triggered}
        <button type="button" {...props} data-test="first" disabled={off}>First</button>
      {/if}
    {/snippet}
    Saves the page
  </Tooltip>
  <button type="button" data-test="second" {@attach tooltip(text, options)}>Second</button>
  <Popover title="Panel">
    {#snippet trigger({ props })}
      <Button
        {...props}
        data-test="both"
        {@attach tooltip("Opens the panel", { openDelay: 0, closeDelay: 0 })}
      >
        Both
      </Button>
    {/snippet}
    <p data-test="panel">In the panel</p>
  </Popover>
  <output data-test="state">{String(open)}</output>
</div>
