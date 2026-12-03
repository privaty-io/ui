<!-- NumberInputs in a native form, each bound to state of the page. -->
<script lang="ts">
  import { setUiConfig } from "../config/context.svelte.js";
  import NumberInput from "./number-input.svelte";
  import type { NumberInputProps } from "./types.js";

  interface Props {
    fields: Partial<NumberInputProps>[];
    locale?: string;
    /** Called with the entries a submit sends. */
    onsend?: (entries: [string, string][]) => void;
    onreset?: (event: Event) => void;
  }

  const { fields, locale = "en-US", onsend, onreset }: Props = $props();

  // svelte-ignore state_referenced_locally
  setUiConfig({ locale });

  // svelte-ignore state_referenced_locally
  const values = $state(fields.map((field) => field.value));
</script>

<form
  {onreset}
  onsubmit={(event) => {
    event.preventDefault();
    onsend?.([...new FormData(event.currentTarget)].map(([name, value]) => [name, String(value)]));
  }}
>
  {#each fields as field, index (index)}
    <NumberInput label="Field {index}" {...field} bind:value={values[index]} />
  {/each}
  <button type="submit">Submit</button>
  <button type="reset">Reset</button>
</form>
<output data-test="values">{JSON.stringify(values)}</output>
