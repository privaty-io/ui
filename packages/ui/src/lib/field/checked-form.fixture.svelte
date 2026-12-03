<!-- Checkboxes or switches in a native form, each with its `checked` bound to state of the page. -->
<script lang="ts" generics="Props extends Record<string, unknown>">
  import type { Component } from "svelte";

  interface HostProps {
    component: Component<Props>;
    fields: Props[];
    /** Called with the entries a submit sends. */
    onsend?: (entries: [string, string][]) => void;
    onreset?: (event: Event) => void;
  }

  const { component: Tested, fields, onsend, onreset }: HostProps = $props();

  // svelte-ignore state_referenced_locally
  const values = $state(fields.map((field) => field.checked));
</script>

<form
  {onreset}
  onsubmit={(event) => {
    event.preventDefault();
    onsend?.([...new FormData(event.currentTarget)].map(([name, value]) => [name, String(value)]));
  }}
>
  {#each fields as field, index (index)}
    <Tested label="Field {index}" {...field} bind:checked={values[index]} />
  {/each}
  <button type="submit">Submit</button>
  <button type="reset">Reset</button>
</form>
<output data-test="values">{JSON.stringify(values)}</output>
