<!-- A NumberInput bound to state of the page it is on, under a locale of the test's choosing. -->
<script lang="ts">
  import { setUiConfig } from "../config/context.svelte.js";
  import NumberInput from "./number-input.svelte";
  import type { NumberInputProps } from "./types.js";

  interface Props {
    /** What the bound state starts as. */
    initial?: number | null;
    locale?: string;
    /** Binds through a function that keeps whole numbers only. */
    wholeOnly?: boolean;
    /** Props of the input. */
    input?: Partial<NumberInputProps>;
  }

  const { initial, locale = "en-US", wholeOnly = false, input = {} }: Props = $props();

  // svelte-ignore state_referenced_locally
  setUiConfig({ locale });

  // svelte-ignore state_referenced_locally
  let value = $state(initial);

  export function set(next: number | null | undefined): void {
    value = next;
  }
</script>

{#if wholeOnly}
  <NumberInput
    label="Count"
    {...input}
    bind:value={
      () => value,
      (next) => {
        value = typeof next === "number" ? Math.round(next) : next;
      }
    }
  />
{:else}
  <NumberInput label="Amount" {...input} bind:value />
{/if}
<output data-test="value">{value === undefined ? "undefined" : JSON.stringify(value)}</output>
