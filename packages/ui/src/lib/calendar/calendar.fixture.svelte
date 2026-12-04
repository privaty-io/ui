<!-- A Calendar whose value and month are state of the page it is on. -->
<script lang="ts">
  import type { Component } from "svelte";
  import { setUiConfig } from "../config/context.svelte.js";
  import type { AnyProps, AnyValue, PageProps } from "./calendar.fixture.js";
  import Calendar from "./calendar.svelte";

  const {
    calendar = {},
    initial,
    view: month,
    locale = "en-GB",
    class: className,
    form = false,
  }: PageProps = $props();

  // The component is generic over its mode, which a component type cannot say.
  const Any = Calendar as unknown as Component<AnyProps, object, "value" | "visibleMonth">;

  // svelte-ignore state_referenced_locally
  setUiConfig({ locale });
  // svelte-ignore state_referenced_locally
  let value = $state(initial);
  // svelte-ignore state_referenced_locally
  let view = $state(month);
  let submitted = $state("");

  export function set(next: AnyValue): void {
    value = next;
  }

  export function show(next: string): void {
    view = next;
  }
</script>

{#snippet field()}
  <Any label="Day" today="2026-03-18" {...calendar} bind:value bind:visibleMonth={view} />
{/snippet}

<div class={className}>
  {#if form}
    <form
      onsubmit={(event) => {
        event.preventDefault();
        submitted = JSON.stringify([...new FormData(event.currentTarget)]);
      }}
    >
      {@render field()}
      <button type="submit">Submit</button>
      <button type="reset">Reset</button>
    </form>
  {:else}
    {@render field()}
  {/if}
</div>
<output data-test="value">{JSON.stringify(value ?? null)}</output>
<output data-test="view">{view ?? ""}</output>
<output data-test="submitted">{submitted}</output>
