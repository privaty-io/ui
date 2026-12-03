<!-- A Checkbox whose `checked` and `indeterminate` are bound to state of the page it is on. -->
<script lang="ts">
  import Checkbox from "./checkbox.svelte";
  import type { CheckboxProps } from "./types.js";

  interface Props {
    /** Props of the checkbox. */
    box?: Partial<CheckboxProps>;
    initial?: boolean;
    mixed?: boolean;
    /** The page keeps what it has: a write through the binding is not taken. */
    refuse?: boolean;
  }

  const { box = {}, initial, mixed, refuse = false }: Props = $props();

  // svelte-ignore state_referenced_locally
  let checked = $state(initial);
  // svelte-ignore state_referenced_locally
  let indeterminate = $state(mixed);

  export function set(next: boolean | undefined): void {
    checked = next;
  }

  export function setMixed(next: boolean): void {
    indeterminate = next;
  }
</script>

<Checkbox
  label="Agree"
  {...box}
  bind:checked={
    () => checked,
    (next) => {
      if (!refuse) checked = next;
    }
  }
  bind:indeterminate
/>
<output data-test="checked">{String(checked)}</output>
<output data-test="mixed">{String(indeterminate)}</output>
