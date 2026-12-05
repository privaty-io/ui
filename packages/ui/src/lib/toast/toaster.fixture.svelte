<!-- A page with the toaster, something to have the focus before it, and what the tests of a
     toast over a modal need: a dialog. -->
<script lang="ts">
  import Dialog from "../dialog/dialog.svelte";
  import type { PageProps } from "./toaster.fixture.js";
  import Toaster from "./toaster.svelte";

  let {
    toaster,
    second = false,
    dialog = false,
    custom = false,
    rtl,
    moving,
  }: PageProps = $props();

  let open = $state(false);

  export function set(next: boolean): void {
    open = next;
  }

  const speed = $derived(moving === true ? "0.1s" : "0s");
</script>

<div
  data-test="page"
  dir={rtl === true ? "rtl" : undefined}
  style:--ui-duration-fast={speed}
  style:--ui-duration-normal={speed}
  style:--ui-duration-slow={speed}
>
  <button type="button" data-test="before">Before</button>
  {#if custom}
    <Toaster {...toaster}>
      {#snippet content({ toast, dismiss })}
        <span data-test="custom">{toast.title}</span>
        <button type="button" data-test="own" onclick={dismiss}>Got it</button>
      {/snippet}
    </Toaster>
  {:else}
    <Toaster {...toaster} />
  {/if}
  {#if second}<Toaster />{/if}
  {#if dialog}
    <Dialog bind:open title="Rename">
      <button type="button" data-test="inside">Inside</button>
    </Dialog>
  {/if}
</div>
