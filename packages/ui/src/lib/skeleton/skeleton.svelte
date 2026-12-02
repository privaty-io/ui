<script lang="ts">
  import { useDefaults } from "../config/use-defaults.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { skeletonRecipe } from "../theme/recipes.js";
  import type { SkeletonProps } from "./types.js";

  let {
    variant: variantProp,
    lines: linesProp,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: SkeletonProps = $props();

  const defaults = useDefaults("Skeleton", ["variant", "lines"]);
  const recipe = useRecipe(skeletonRecipe);

  const variant = $derived(variantProp ?? defaults()?.variant ?? "block");
  const lines = $derived(Math.max(1, Math.floor(linesProp ?? defaults()?.lines ?? 1)));
</script>

<div
  data-ui="skeleton"
  {...rest}
  bind:this={ref}
  aria-hidden="true"
  data-variant={variant}
  class={recipe.root({ variant }, className)}
>
  {#if variant === "text"}
    {#each { length: lines }, index (index)}
      <div data-ui="skeleton.line" class={recipe.part("line", classes?.line)}></div>
    {/each}
  {/if}
</div>
