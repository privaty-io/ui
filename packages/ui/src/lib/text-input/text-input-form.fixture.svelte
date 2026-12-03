<!-- TextInputs in a native form, each bound to state of the page. -->
<script lang="ts">
  import TextInput from "./text-input.svelte";
  import type { TextInputProps } from "./types.js";

  interface Props {
    fields: Partial<TextInputProps>[];
    /** Called with the entries a submit sends. */
    onsend?: (entries: [string, string][]) => void;
    onreset?: (event: Event) => void;
    submitDisabled?: boolean;
  }

  const { fields, onsend, onreset, submitDisabled = false }: Props = $props();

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
    <TextInput label="Field {index}" {...field} bind:value={values[index]} />
  {/each}
  <button type="submit" disabled={submitDisabled}>Submit</button>
  <button type="reset">Reset</button>
</form>
<output data-test="values">{JSON.stringify(values)}</output>
