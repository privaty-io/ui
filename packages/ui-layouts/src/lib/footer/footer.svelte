<script lang="ts">
  import { Tile } from "@privaty/ui";
  import { useRecipe } from "@privaty/ui/recipes";
  import { footerRecipe } from "../theme/recipes.js";
  import type { FooterProps } from "./types.js";

  let {
    children,
    trailing,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: FooterProps = $props();

  const recipe = useRecipe(footerRecipe);
</script>

<Tile
  data-ui="footer"
  {...rest}
  role={rest.role ?? "contentinfo"}
  bind:ref
  class={recipe.root(undefined, className)}
>
  {#if children}
    <div data-ui="footer.content" class={recipe.part("content", classes?.content)}>
      {@render children()}
    </div>
  {/if}
  {#if trailing}
    <div data-ui="footer.trailing" class={recipe.part("trailing", classes?.trailing)}>
      {@render trailing()}
    </div>
  {/if}
</Tile>
