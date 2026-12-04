<script lang="ts">
  import { useDefaults } from "../config/use-defaults.js";
  import MenuRow from "./menu-row.svelte";
  import { useLevel } from "./menu-root.svelte.js";
  import type { MenuItemProps } from "./types.js";

  let { children, closeOnSelect, ref = $bindable(), ...rest }: MenuItemProps = $props();

  const level = useLevel("MenuItem");
  const defaults = useDefaults("MenuItem", ["closeOnSelect"]);
</script>

{#if level}
  <MenuRow
    {...rest}
    bind:ref
    {level}
    role="menuitem"
    label={children}
    onactivate={() => {
      level.root.selected(closeOnSelect ?? defaults()?.closeOnSelect);
    }}
  />
{/if}
