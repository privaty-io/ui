<script lang="ts">
  import Content from "../internal/content.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { menuGroupRecipe } from "../theme/recipes.js";
  import { useLevel } from "./menu-root.svelte.js";
  import type { MenuGroupProps } from "./types.js";

  let {
    label,
    children,
    class: className,
    classes,
    ref = $bindable(),
    id: idProp,
    ...rest
  }: MenuGroupProps = $props();

  const uid = $props.id();
  const level = useLevel("MenuGroup");
  const recipe = useRecipe(menuGroupRecipe);
  const id = $derived(idProp ?? uid);
</script>

{#if level}
  <div
    data-ui="menu-group"
    {...rest}
    bind:this={ref}
    {id}
    role="group"
    aria-labelledby={label === undefined ? rest["aria-labelledby"] : `${id}-label`}
    class={recipe.root(undefined, className)}
  >
    {#if label !== undefined}
      <div id="{id}-label" data-ui="menu-group.label" class={recipe.part("label", classes?.label)}>
        <Content value={label} />
      </div>
    {/if}
    {@render children()}
  </div>
{/if}
