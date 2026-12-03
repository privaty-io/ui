<!-- A Switch whose `checked` is bound to state of the page it is on. -->
<script lang="ts">
  import Switch from "./switch.svelte";
  import type { SwitchProps } from "./types.js";

  interface Props {
    /** Props of the switch. */
    control?: Partial<SwitchProps>;
    initial?: boolean;
    /** The page keeps what it has: a write through the binding is not taken. */
    refuse?: boolean;
  }

  const { control = {}, initial, refuse = false }: Props = $props();

  // svelte-ignore state_referenced_locally
  let checked = $state(initial);

  export function set(next: boolean | undefined): void {
    checked = next;
  }
</script>

<Switch
  label="Notify"
  {...control}
  bind:checked={
    () => checked,
    (next) => {
      if (!refuse) checked = next;
    }
  }
/>
<output data-test="checked">{String(checked)}</output>
