<!-- A TextInput bound to state of the page it is on. -->
<script lang="ts">
  import TextInput from "./text-input.svelte";
  import type { TextInputProps } from "./types.js";

  interface Props {
    /** What the bound state starts as. */
    initial?: string;
    /** Binds through a function that refuses everything but digits. */
    digitsOnly?: boolean;
    /** Props of the input. */
    input?: Partial<TextInputProps>;
  }

  const { initial, digitsOnly = false, input = {} }: Props = $props();

  // svelte-ignore state_referenced_locally
  let value = $state(initial);

  export function set(next: string | undefined): void {
    value = next;
  }
</script>

{#if digitsOnly}
  <TextInput
    label="Code"
    {...input}
    bind:value={
      () => value,
      (next) => {
        if (/^\d*$/u.test(next ?? "")) value = next;
      }
    }
  />
{:else}
  <TextInput label="Name" {...input} bind:value />
{/if}
<output data-test="value">{value === undefined ? "undefined" : JSON.stringify(value)}</output>
