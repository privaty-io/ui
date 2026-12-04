<script lang="ts">
  import { useRecipe } from "../recipes/use-recipe.js";
  import { menuSeparatorRecipe } from "../theme/recipes.js";
  import { useLevel } from "./menu-root.svelte.js";
  import type { MenuSeparatorProps } from "./types.js";

  let { class: className, ref = $bindable(), ...rest }: MenuSeparatorProps = $props();

  const level = useLevel("MenuSeparator");
  const recipe = useRecipe(menuSeparatorRecipe);
</script>

{#if level}
  <div
    data-ui="menu-separator"
    {...rest}
    bind:this={ref}
    role="separator"
    class={recipe.root(undefined, className)}
  ></div>
{/if}
