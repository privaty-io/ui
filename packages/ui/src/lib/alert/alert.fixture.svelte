<!-- An alert between two buttons, bound the way a page binds it, with a way to refuse a dismissal. -->
<script lang="ts">
  import Alert from "./alert.svelte";
  import type { AlertChangeDetail } from "./types.js";

  interface Props {
    initial?: boolean;
    /** Keep the alert open, whatever the user does. */
    refuse?: boolean;
    /** Leaves out the button after the alert, so the one before it is the nearest. */
    last?: boolean;
    onopenchange?: (open: boolean, detail: AlertChangeDetail) => void;
  }

  const { initial, refuse = false, last = false, onopenchange }: Props = $props();

  // svelte-ignore state_referenced_locally
  let open = $state(initial);
</script>

<button type="button" data-test="before" onclick={() => (open = true)}>Show</button>
<Alert
  dismissible
  title="Tip"
  bind:open={
    () => open,
    (next) => {
      if (!refuse) open = next;
    }
  }
  {onopenchange}
>
  Paste a spreadsheet.
</Alert>
{#if !last}<button type="button" data-test="after">After</button>{/if}
<output data-test="state">{String(open)}</output>
