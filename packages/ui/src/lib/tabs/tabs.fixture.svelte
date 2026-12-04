<!-- A Tabs whose value and whose tabs are state of the page it is on. -->
<script lang="ts">
  import type { Key } from "../types.js";
  import Tab from "./tab.svelte";
  import type { Item, PageProps } from "./tabs.fixture.js";
  import Tabs from "./tabs.svelte";

  const {
    tabs = {},
    items: given = [
      { value: "one", label: "One" },
      { value: "two", label: "Two" },
      { value: "three", label: "Three" },
    ],
    initial = null,
    content = "text",
    onvaluechange,
  }: PageProps = $props();

  // svelte-ignore state_referenced_locally
  let value = $state(initial);
  // svelte-ignore state_referenced_locally
  let items = $state.raw(given);

  export function set(next: Key | null): void {
    value = next;
  }

  export function list(next: Item[]): void {
    items = next;
  }
</script>

<button type="button" data-test="before">Before</button>
<Tabs aria-label="Sections" {...tabs} bind:value {onvaluechange}>
  {#each items as item (item.id ?? item.value)}
    <Tab value={item.value} label={item.label} disabled={item.disabled}>
      <p>Panel {item.label}</p>
      {#if content === "button"}<button type="button">Inside {item.label}</button>{/if}
      {#if content === "field"}<input aria-label="Note {item.label}" />{/if}
    </Tab>
  {/each}
</Tabs>
<button type="button" data-test="after">After</button>
<output data-test="value">{JSON.stringify(value)}</output>
