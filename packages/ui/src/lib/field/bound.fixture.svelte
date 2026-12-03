<!-- Any text control, bound to state of the page it is on. -->
<script lang="ts" generics="Props extends Record<string, unknown>">
  import type { Component } from "svelte";

  interface HostProps {
    component: Component<Props>;
    /** What the bound state starts as. */
    initial?: string;
    /** Props of the control. */
    control: Props;
  }

  const { component: Tested, initial, control }: HostProps = $props();

  // svelte-ignore state_referenced_locally
  let value = $state(initial);

  export function set(next: string | undefined): void {
    value = next;
  }
</script>

<Tested {...control} bind:value />
<output data-test="value">{value === undefined ? "undefined" : JSON.stringify(value)}</output>
