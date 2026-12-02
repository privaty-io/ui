<script lang="ts">
  import { useDefaults } from "../config/use-defaults.js";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { badgeRecipe } from "../theme/recipes.js";
  import type { BadgeProps } from "./types.js";

  let {
    tone: toneProp,
    variant: variantProp,
    size: sizeProp,
    icon,
    children,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: BadgeProps = $props();

  const defaults = useDefaults("Badge", ["tone", "variant", "size"]);
  const recipe = useRecipe(badgeRecipe);

  const tone = $derived(toneProp ?? defaults()?.tone ?? "neutral");
  const variant = $derived(variantProp ?? defaults()?.variant ?? "soft");
  const size = $derived(sizeProp ?? defaults()?.size ?? "md");
</script>

<span
  data-ui="badge"
  {...rest}
  bind:this={ref}
  data-variant={variant}
  data-tone={tone}
  data-size={size}
  class={recipe.root({ size, tone, variant }, className)}
>
  {#if variant === "dot"}
    <span data-ui="badge.dot" aria-hidden="true" class={recipe.part("dot", classes?.dot)}></span>
  {:else if icon}
    <span data-ui="badge.icon" class={recipe.part("icon", classes?.icon)}><Icon {icon} /></span>
  {/if}
  <span data-ui="badge.label" class={recipe.part("label", classes?.label)}>
    {@render children()}
  </span>
</span>
