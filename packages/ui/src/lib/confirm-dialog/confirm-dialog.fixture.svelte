<!-- A page with a ConfirmDialog and its trigger. `onconfirm` is the page's: what it returns
     is set by the test, and a promise it returns is settled by the test. -->
<script lang="ts">
  import Button from "../button/button.svelte";
  import ConfirmDialog from "./confirm-dialog.svelte";
  import type { ConfirmDialogProps } from "./types.js";

  interface Props {
    /** Props of the dialog. */
    dialog?: Partial<ConfirmDialogProps>;
    /** What `onconfirm` does: returns nothing, returns false, or returns a promise. */
    answer?: "nothing" | "false" | "promise";
    listed?: boolean;
    triggered?: boolean;
  }

  const { dialog = {}, answer = "nothing", listed = false, triggered = true }: Props = $props();

  let open = $state(false);
  let confirmed = $state(0);
  let cancelled = $state(0);
  let settle: { resolve: (value: unknown) => void; reject: (reason: Error) => void } | null = null;

  export function set(next: boolean): void {
    open = next;
  }

  /** Settles the promise `onconfirm` returned. */
  export function finish(how: "resolve" | "false" | "reject"): void {
    if (how === "reject") settle?.reject(new Error("Could not delete"));
    else settle?.resolve(how === "false" ? false : undefined);
  }

  function onconfirm(): unknown {
    confirmed += 1;
    if (answer === "false") return false;
    if (answer === "nothing") return undefined;
    return new Promise((resolve, reject) => {
      settle = { resolve, reject };
    });
  }
</script>

{#snippet list()}
  <ul data-test="list"><li>Three invoices</li></ul>
{/snippet}

<!-- Something that takes focus around the trigger, as a table row or a list item does. -->
<div class="p-4" tabindex="-1" data-test="row">
  <ConfirmDialog
    title="Delete supplier?"
    description="This cannot be undone."
    children={listed ? list : undefined}
    {onconfirm}
    oncancel={() => (cancelled += 1)}
    {...dialog}
    bind:open
  >
    {#snippet trigger({ props })}
      {#if triggered}<Button {...props} data-test="trigger">Delete</Button>{/if}
    {/snippet}
  </ConfirmDialog>
  <button type="button" data-test="fallback">Something else</button>
  <output data-test="state">{String(open)} {confirmed} {cancelled}</output>
</div>
