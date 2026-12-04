<!-- A Collapsible whose `open` is state of the page it is on. -->
<script lang="ts">
  import Collapsible from "./collapsible.svelte";
  import type { PageProps } from "./collapsible.fixture.js";

  const {
    collapsible = {},
    initial = false,
    refuse = false,
    trigger: kind = "title",
    onopenchange,
  }: PageProps = $props();

  // svelte-ignore state_referenced_locally
  let open = $state(initial);
  let lines = $state(1);

  export function set(next: boolean): void {
    open = next;
  }

  export function more(): void {
    lines += 4;
  }
</script>

{#snippet own({ props: bag, open: shown }: import("../layers/types.js").TriggerArgs)}
  <h3><button type="button" data-test="own" {...bag}>{shown ? "Hide" : "Show"}</button></h3>
{/snippet}

{#snippet unspread()}
  <button type="button" data-test="own">Nothing</button>
{/snippet}

<Collapsible
  title={kind === "none" ? undefined : "More"}
  {...collapsible}
  trigger={kind === "own" ? own : kind === "unspread" ? unspread : undefined}
  {onopenchange}
  bind:open={
    () => open,
    (next) => {
      if (!refuse) open = next;
    }
  }
>
  {#each { length: lines }, index (index)}
    <p>Line {index + 1}</p>
  {/each}
  <input aria-label="Inside" />
</Collapsible>
<p data-test="after">After</p>
<output data-test="value">{open}</output>
