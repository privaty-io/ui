<script lang="ts">
  import { useDefaults } from "../config/use-defaults.js";
  import MenuRow from "./menu-row.svelte";
  import { useLevel } from "./menu-root.svelte.js";
  import type { MenuCheckboxItemProps } from "./types.js";

  let {
    children,
    checked: checkedProp = $bindable(),
    oncheckedchange,
    closeOnSelect,
    ref = $bindable(),
    ...rest
  }: MenuCheckboxItemProps = $props();
  const checked = $derived(checkedProp ?? false);

  const level = useLevel("MenuCheckboxItem");
  const defaults = useDefaults("MenuCheckboxItem", ["closeOnSelect"]);

  function toggle(): void {
    const next = !checked;
    checkedProp = next;
    // A function binding may have refused.
    if (checked === next) oncheckedchange?.(next, {});
  }
</script>

{#if level}
  <MenuRow
    {...rest}
    bind:ref
    {level}
    role="menuitemcheckbox"
    label={children}
    {checked}
    onactivate={() => {
      toggle();
      level.root.selected(closeOnSelect ?? defaults()?.closeOnSelect);
    }}
  />
{/if}
