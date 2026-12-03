<!-- A RadioGroup whose `value` is bound to state of the page it is on. -->
<script lang="ts">
  import { Group, type GroupProps } from "./radio-group.fixture.js";

  interface Props {
    /** Props of the group. */
    group?: Partial<GroupProps>;
    initial?: string | null;
    /** The page keeps what it has: a write through the binding is not taken. */
    refuse?: boolean;
  }

  const { group = {}, initial, refuse = false }: Props = $props();

  // svelte-ignore state_referenced_locally
  let value = $state(initial);

  export function set(next: string | null | undefined): void {
    value = next;
  }
</script>

<Group
  label="Size"
  options={["Small", "Medium", "Large"]}
  {...group}
  bind:value={
    () => value,
    (next) => {
      if (!refuse) value = next;
    }
  }
/>
<output data-test="value">{value === undefined ? "undefined" : JSON.stringify(value)}</output>
