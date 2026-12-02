<script lang="ts">
  import { useRecipe } from "../recipes/use-recipe.js";
  import { canvasRecipe } from "../theme/recipes.js";
  import type { CanvasProps } from "./types.js";

  let { children, class: className, ref = $bindable(), ...rest }: CanvasProps = $props();

  const recipe = useRecipe(canvasRecipe);
</script>

<div data-ui="canvas" {...rest} bind:this={ref} class={recipe.root(undefined, className)}>
  {@render children()}
</div>
