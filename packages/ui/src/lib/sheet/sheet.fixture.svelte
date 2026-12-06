<!-- A page with a Sheet and its trigger. -->
<script lang="ts">
  import Button from "../button/button.svelte";
  import Sheet from "./sheet.svelte";
  import type { SheetProps } from "./types.js";

  interface Props {
    /** Props of the sheet. */
    sheet?: Partial<SheetProps>;
    /** The binding refuses to close. */
    refuse?: boolean;
    /**
     * What the body holds: buttons, a text field before them, more than fits, a field after
     * that, or more than fits with nothing in it that takes focus.
     */
    content?: "buttons" | "field" | "long" | "deep" | "text";
    footed?: boolean;
    duration?: string;
  }

  const {
    sheet = {},
    refuse = false,
    content = "buttons",
    footed = false,
    duration = "0s",
  }: Props = $props();

  let open = $state(false);

  export function set(next: boolean): void {
    open = next;
  }
</script>

{#snippet foot()}
  <button type="button" data-test="done">Done</button>
{/snippet}

<div style:--ui-duration-slow={duration} style:--ui-duration-normal={duration} class="p-4">
  <Sheet
    title="Share"
    footer={footed ? foot : undefined}
    {...sheet}
    bind:open={
      () => open,
      (next) => {
        if (next || !refuse) open = next;
      }
    }
  >
    {#snippet trigger({ props })}
      <Button {...props} data-test="trigger">Share</Button>
    {/snippet}
    {#snippet children({ close })}
      {#if content === "field"}<input data-test="field" aria-label="Name" />{/if}
      {#if content !== "text"}
        <button type="button" data-test="first" onclick={close}>Copy link</button>
      {/if}
      {#if content === "long" || content === "deep" || content === "text"}
        <div data-test="tall" style="height: 2000px">Long</div>
      {/if}
      {#if content === "deep"}<input data-test="deep" aria-label="Last" />{/if}
    {/snippet}
  </Sheet>
  <output data-test="state">{String(open)}</output>
</div>
