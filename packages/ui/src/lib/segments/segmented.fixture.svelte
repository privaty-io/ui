<!-- A control that is typed in segments, whose value is state of the page it is on. -->
<script lang="ts">
  import { setUiConfig } from "../config/context.svelte.js";
  import DateInput from "../date-input/date-input.svelte";
  import DatePicker from "../date-picker/date-picker.svelte";
  import MonthPicker from "../month-picker/month-picker.svelte";
  import TimeInput from "../time-input/time-input.svelte";
  import TimePicker from "../time-picker/time-picker.svelte";
  import WeekPicker from "../week-picker/week-picker.svelte";
  import type { PageProps } from "./segmented.fixture.js";

  const {
    kind = "date",
    control = {},
    initial,
    locale = "en-GB",
    form = false,
    gated = false,
    open: opens,
  }: PageProps = $props();

  // svelte-ignore state_referenced_locally
  setUiConfig({ locale });
  // svelte-ignore state_referenced_locally
  let value = $state(initial);
  // svelte-ignore state_referenced_locally
  let open = $state(opens);
  let submitted = $state("");

  export function set(next: string | null): void {
    value = next;
  }
</script>

{#snippet field()}
  {#if kind === "time"}
    <TimeInput label="Opens at" {...control} bind:value />
  {:else if kind === "time-picker"}
    <TimePicker label="Opens at" {...control} bind:value bind:open />
  {:else if kind === "date-picker"}
    <DatePicker label="Born" today="2026-03-18" {...control} bind:value bind:open />
  {:else if kind === "month-picker"}
    <MonthPicker label="Period" today="2026-03-18" {...control} bind:value bind:open />
  {:else if kind === "week-picker"}
    <WeekPicker label="Delivery" today="2026-03-18" {...control} bind:value bind:open />
  {:else}
    <DateInput label="Born" {...control} bind:value />
  {/if}
{/snippet}

{#if form !== false}
  <form
    id="owner"
    onsubmit={(event) => {
      event.preventDefault();
      submitted = JSON.stringify([...new FormData(event.currentTarget)]);
    }}
  >
    {#if form === true}
      {@render field()}
    {/if}
    <button type="submit" disabled={gated}>Submit</button>
    <button type="reset">Reset</button>
  </form>
  {#if form === "outside"}
    {@render field()}
  {/if}
{:else}
  {@render field()}
{/if}
<button type="button" data-test="after">After</button>
<output data-test="value">{JSON.stringify(value ?? null)}</output>
<output data-test="submitted">{submitted}</output>
<output data-test="open">{String(open ?? false)}</output>
