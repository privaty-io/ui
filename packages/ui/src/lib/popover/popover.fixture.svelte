<!-- A Popover on a page with something before and after it, bound to state of that page. -->
<script lang="ts">
  import Button from "../button/button.svelte";
  import Popover from "./popover.svelte";
  import type { PopoverProps } from "./types.js";

  interface Props {
    /** Props of the popover. */
    popover?: Partial<PopoverProps>;
    initial?: boolean;
    /** The page keeps the popover open: a close through the binding is not taken. */
    refuse?: boolean;
    /** A second popover inside the first. */
    nested?: boolean;
    /** A popover of its own beside the first. */
    other?: boolean;
    /** The first popover has no trigger. */
    bare?: boolean;
    /** The trigger is in the page. */
    triggered?: boolean;
    /** The exit transition takes this long. Default: no time. */
    duration?: string;
  }

  const {
    popover = {},
    initial = false,
    refuse = false,
    nested = false,
    other = false,
    bare = false,
    triggered = true,
    duration = "0s",
  }: Props = $props();

  // svelte-ignore state_referenced_locally
  let open = $state(initial);
  let innerOpen = $state(false);

  export function set(next: boolean): void {
    open = next;
  }
</script>

{#snippet content({ close }: { close: () => void })}
  <input data-test="first" aria-label="Name" />
  {#if nested}
    <Popover title="Inner" bind:open={innerOpen}>
      {#snippet trigger({ props })}
        <Button {...props} data-test="inner-trigger">More</Button>
      {/snippet}
      <button type="button" data-test="inner-button">Inside</button>
    </Popover>
  {/if}
  <button type="button" data-test="done" onclick={close}>Done</button>
{/snippet}

<div style:--ui-duration-normal={duration} class="p-4">
  <button type="button" data-test="before">Before</button>
  {#if bare}
    <Popover
      aria-label="Details"
      children={content}
      {...popover}
      bind:open={
        () => open,
        (next) => {
          if (next || !refuse) open = next;
        }
      }
    />
  {:else}
    <Popover
      title="Filters"
      children={content}
      {...popover}
      bind:open={
        () => open,
        (next) => {
          if (next || !refuse) open = next;
        }
      }
    >
      {#snippet trigger({ props })}
        {#if triggered}<Button {...props} data-test="trigger">Filters</Button>{/if}
      {/snippet}
    </Popover>
  {/if}
  <button type="button" data-test="after">After</button>
  {#if other}
    <Popover title="Other">
      {#snippet trigger({ props })}
        <Button {...props} data-test="other-trigger">Other</Button>
      {/snippet}
      <p data-test="other-content">Something else</p>
    </Popover>
  {/if}
  <output data-test="state">{String(open)} {String(innerOpen)}</output>
</div>
