<!-- @component
The icon of a ThemeToggle: every preference's icon, and every preference's name as the button's
description. All of them are rendered, and CSS shows the one that matches `data-theme-preference`
on the root element, so the markup is the same on the server and in the browser whatever the
preference is.
-->
<script lang="ts">
  import type { ClassValue } from "svelte/elements";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { themeToggleRecipe } from "../theme/recipes.js";
  import { getThemeToggleContext } from "./theme-toggle-context.js";

  // It stands where an icon does and is handed an icon's class, which belongs on each icon
  // inside and is put there by `Icon` itself.
  const { class: _class }: { class?: ClassValue | null } = $props();

  const toggle = getThemeToggleContext();
  const recipe = useRecipe(themeToggleRecipe);
</script>

{#if toggle}
  {#each toggle.entries as entry (entry.preference)}
    <span
      data-ui="theme-toggle.icon"
      data-preference={entry.preference}
      data-current={toggle.current === entry.preference ? "" : undefined}
      class={recipe.part("icon")}
    >
      <Icon icon={entry.icon} />
    </span>
  {/each}
  <span
    id={toggle.descriptionId}
    data-ui="theme-toggle.description"
    class={recipe.part("description")}
  >
    {#each toggle.entries as entry (entry.preference)}
      <span
        data-ui="theme-toggle.label"
        data-preference={entry.preference}
        data-current={toggle.current === entry.preference ? "" : undefined}
        class={recipe.part("label")}>{entry.label}</span
      >
    {/each}
  </span>
{/if}
