<script lang="ts">
  import { DEV } from "esm-env";
  import { useDefaults } from "../config/use-defaults.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { dividerRecipe } from "../theme/recipes.js";
  import type { DividerProps } from "./types.js";

  let {
    orientation: orientationProp,
    children,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: DividerProps = $props();

  const uid = $props.id();
  const defaults = useDefaults("Divider", ["orientation"]);
  const recipe = useRecipe(dividerRecipe);

  const orientation = $derived(orientationProp ?? defaults()?.orientation ?? "horizontal");
  const labelled = $derived(children !== undefined && orientation === "horizontal");

  $effect(() => {
    if (DEV && children !== undefined && orientation === "vertical") {
      console.warn(
        "[@privaty/ui] Divider: a vertical divider cannot hold text. The text is not rendered.",
      );
    }
  });
</script>

<!-- A separator's own content is not exposed, so the text names it through a reference. -->
<div
  data-ui="divider"
  role="separator"
  aria-orientation={orientation === "vertical" ? "vertical" : undefined}
  aria-labelledby={labelled ? `${uid}-label` : undefined}
  {...rest}
  bind:this={ref}
  data-orientation={orientation}
  data-labelled={labelled ? "" : undefined}
  class={recipe.root({ orientation }, className)}
>
  {#if labelled && children}
    <span data-ui="divider.line" aria-hidden="true" class={recipe.part("line", classes?.line)}
    ></span>
    <span id="{uid}-label" data-ui="divider.label" class={recipe.part("label", classes?.label)}>
      {@render children()}
    </span>
    <span data-ui="divider.line" aria-hidden="true" class={recipe.part("line", classes?.line)}
    ></span>
  {/if}
</div>
