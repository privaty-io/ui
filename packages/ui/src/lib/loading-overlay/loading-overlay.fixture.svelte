<!-- A region that reloads, in a form, between two buttons: with a second region, a popover and
     a dialog inside it when a test asks for them. -->
<script lang="ts">
  import Button from "../button/button.svelte";
  import Dialog from "../dialog/dialog.svelte";
  import Popover from "../popover/popover.svelte";
  import LoadingOverlay from "./loading-overlay.svelte";
  import type { LoadingOverlayProps } from "./types.js";

  interface Props {
    /** Props of the overlay. */
    overlay?: Partial<LoadingOverlayProps>;
    initial?: boolean;
    /** The spinner delay. */
    delay?: string;
    named?: boolean;
    /** A second overlay inside the first. */
    nested?: boolean;
    /** A popover and a dialog whose triggers are in the region. */
    layers?: boolean;
    /** The region is taller than the viewport. */
    tall?: boolean;
    /** The button in the region is taken away. */
    gone?: boolean;
  }

  const {
    overlay = {},
    initial = false,
    delay = "30ms",
    named = true,
    nested = false,
    layers = false,
    tall = false,
    gone = false,
  }: Props = $props();

  // svelte-ignore state_referenced_locally
  let loading = $state(initial);
  let inner = $state(false);

  export function set(next: boolean, which: "outer" | "inner" = "outer"): void {
    if (which === "inner") inner = next;
    else loading = next;
  }
</script>

<div style:--ui-delay-spinner={delay} style:--ui-duration-normal="0s" class="p-4">
  <button type="button" data-test="outside">Outside</button>
  <form data-test="form">
    <LoadingOverlay aria-label={named ? "Orders" : undefined} {loading} {...overlay}>
      <input data-test="field" name="reference" aria-label="Reference" />
      {#if !gone}<button type="button" data-test="inside">Inside</button>{/if}
      <div data-test="scroller" style="height: 40px; overflow: auto">
        <div style="height: 400px">Rows</div>
      </div>
      {#if nested}
        <LoadingOverlay aria-label="Lines" loading={inner} data-test="inner">
          <button type="button" data-test="deep">Deep</button>
        </LoadingOverlay>
      {/if}
      {#if layers}
        <Popover title="More">
          {#snippet trigger({ props })}
            <Button {...props} data-test="open-popup">More</Button>
          {/snippet}
          <p data-test="popup">Details</p>
        </Popover>
        <Dialog title="Order">
          {#snippet trigger({ props })}
            <Button {...props} data-test="open-dialog">Open</Button>
          {/snippet}
          <button type="button" data-test="in-dialog">In the dialog</button>
        </Dialog>
      {/if}
      {#if tall}<div style="height: 3000px">Tall</div>{/if}
    </LoadingOverlay>
  </form>
  <button type="button" data-test="after">After</button>
</div>
