<!-- A Combobox bound to state of the page it is on, with something to tab to on either side
     and something that takes no focus to press. -->
<script lang="ts">
  import { countries, Field, type PageProps } from "./combobox.fixture.js";

  const { combo = {}, initial = null, footer = false }: PageProps = $props();

  // svelte-ignore state_referenced_locally
  let value = $state(initial);
  let open = $state(false);
  let query = $state("");
  let made = $state(0);

  export function set(next: string | null): void {
    value = next;
  }
</script>

{#snippet foot({ query: typed, close }: { query: string; close: () => void })}
  <button type="button" data-test="create" onclick={() => (made += 1)}>Create {typed}</button>
  <button type="button" data-test="done" onclick={close}>Done</button>
{/snippet}

<div style:--ui-duration-fast="0s" style:--ui-duration-normal="0s" style:--ui-duration-slow="0s">
  <button type="button" data-test="before">Before</button>
  <Field
    label="Country"
    options={countries}
    footer={footer ? foot : undefined}
    {...combo}
    bind:value
    bind:open
    bind:query
  />
  <button type="button" data-test="after">After</button>
  <p data-test="outside" style:margin-top="24rem">Nothing to focus</p>
</div>
<output data-test="value">{JSON.stringify(value)}</output>
<output data-test="state">{String(open)} "{query}" {made}</output>
