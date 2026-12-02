<script lang="ts">
  import { useRecipe } from "../recipes/use-recipe.js";
  import { kbdRecipe } from "../theme/recipes.js";
  import VisuallyHidden from "../visually-hidden/visually-hidden.svelte";
  import type { KbdProps } from "./types.js";

  let { children, label, class: className, ref = $bindable(), ...rest }: KbdProps = $props();

  const recipe = useRecipe(kbdRecipe);
</script>

<kbd data-ui="kbd" {...rest} bind:this={ref} class={recipe.root(undefined, className)}>
  {#if label === undefined}
    {@render children()}
  {:else}
    <span data-ui="kbd.glyph" aria-hidden="true">{@render children()}</span>
    <VisuallyHidden>{label}</VisuallyHidden>
  {/if}
</kbd>
