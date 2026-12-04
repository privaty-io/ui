<script lang="ts" generics="V extends Key">
  import type { Key } from "../types.js";
  import MenuGroup from "./menu-group.svelte";
  import { setRadioChoice } from "./radio.js";
  import type { MenuRadioGroupProps } from "./types.js";

  let {
    value: valueProp = $bindable(),
    onvaluechange,
    ref = $bindable(),
    ...rest
  }: MenuRadioGroupProps<V> = $props();
  const value = $derived(valueProp ?? null);

  setRadioChoice({
    value: () => value,
    choose: (next) => {
      if (next === value) return;
      // The items of the group are given its values, which the context cannot say.
      const chosen = next as V;
      valueProp = chosen;
      // A function binding may have refused.
      if (value === chosen) onvaluechange?.(chosen, {});
    },
  });
</script>

<MenuGroup {...rest} bind:ref />
