<!-- A DateRangePicker whose value is state of the page it is on. Today is 18 March 2026. -->
<script lang="ts">
  import { setUiConfig } from "../config/context.svelte.js";
  import type { DateRange } from "../dates/types.js";
  import DateRangePicker from "./date-range-picker.svelte";
  import type { PageProps } from "./date-range-picker.fixture.js";

  const {
    control = {},
    initial,
    locale = "en-GB",
    form = false,
    open: opens,
    width,
  }: PageProps = $props();

  // svelte-ignore state_referenced_locally
  setUiConfig({ locale });
  // svelte-ignore state_referenced_locally
  let value = $state<DateRange | null | undefined>(initial);
  // svelte-ignore state_referenced_locally
  let open = $state(opens);
  let submitted = $state("");

  export function set(next: DateRange | null): void {
    value = next;
  }
</script>

{#snippet field()}
  <div style:width>
    <DateRangePicker label="Stay" today="2026-03-18" {...control} bind:value bind:open />
  </div>
{/snippet}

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
<button type="button" data-test="after">After</button>
<output data-test="value">{JSON.stringify(value ?? null)}</output>
<output data-test="submitted">{submitted}</output>
<output data-test="open">{String(open ?? false)}</output>
