<script lang="ts">
  import { DEV } from "esm-env";
  import type { Component } from "svelte";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { iconRecipe } from "../theme/recipes.js";
  import type { IconSource } from "../types.js";
  import type { IconProps } from "./types.js";

  const { icon, size, label, class: className, ...rest }: IconProps = $props();

  const config = getUiConfig();
  const recipe = useRecipe(iconRecipe);

  const Source = $derived.by(() => {
    const found = typeof icon === "string" ? (config.icons[icon] as IconSource | undefined) : icon;
    if (DEV && !found) {
      console.warn(
        `[@privaty/ui] Icon: no icon named "${String(icon)}" in config. Nothing is rendered.`,
      );
    }
    // An icon component takes the attributes of its <svg>; IconSource only promises `class`.
    return found as Component<Record<string, unknown>> | undefined;
  });
</script>

{#if Source}
  <Source
    aria-hidden={label === undefined ? "true" : undefined}
    role={label === undefined ? undefined : "img"}
    aria-label={label}
    {...rest}
    data-ui="icon"
    data-size={size}
    class={recipe.root({ size }, className)}
  />
{/if}
