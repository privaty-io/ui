<script lang="ts" generics="V extends Key">
  import { DEV } from "esm-env";
  import { useDefaults } from "../config/use-defaults.js";
  import type { Key } from "../types.js";
  import MenuRow from "./menu-row.svelte";
  import { useLevel } from "./menu-root.svelte.js";
  import { useRadioChoice } from "./radio.js";
  import type { MenuRadioItemProps } from "./types.js";

  let {
    children,
    value,
    closeOnSelect,
    ref = $bindable(),
    ...rest
  }: MenuRadioItemProps<V> = $props();

  const level = useLevel("MenuRadioItem");
  const group = useRadioChoice();
  const defaults = useDefaults("MenuRadioItem", ["closeOnSelect"]);

  if (DEV && level && !group) {
    console.warn("[@privaty/ui] MenuRadioItem: used outside a MenuRadioGroup. It renders nothing.");
  }
</script>

{#if level && group}
  <MenuRow
    {...rest}
    bind:ref
    {level}
    role="menuitemradio"
    label={children}
    checked={group.value() === value}
    onactivate={() => {
      group.choose(value);
      level.root.selected(closeOnSelect ?? defaults()?.closeOnSelect);
    }}
  />
{/if}
