<script lang="ts">
  import { useDefaults } from "../config/use-defaults.js";
  import Icon from "../icon/icon.svelte";
  import Content from "../internal/content.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { emptyStateRecipe } from "../theme/recipes.js";
  import type { EmptyStateProps } from "./types.js";

  let {
    title,
    description,
    icon,
    headingLevel,
    size: sizeProp,
    actions,
    children,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: EmptyStateProps = $props();

  const defaults = useDefaults("EmptyState", ["headingLevel", "size"]);
  const recipe = useRecipe(emptyStateRecipe);

  const size = $derived(sizeProp ?? defaults()?.size ?? "md");
  const level = $derived(headingLevel ?? defaults()?.headingLevel ?? 3);
</script>

<div
  data-ui="empty-state"
  {...rest}
  bind:this={ref}
  data-size={size}
  class={recipe.root({ size }, className)}
>
  {#if icon}
    <span data-ui="empty-state.icon" class={recipe.part("icon", classes?.icon)}>
      <Icon {icon} />
    </span>
  {/if}
  <svelte:element
    this={`h${level}`}
    data-ui="empty-state.title"
    class={recipe.part("title", classes?.title)}
  >
    <Content value={title} />
  </svelte:element>
  {#if description !== undefined}
    <p data-ui="empty-state.description" class={recipe.part("description", classes?.description)}>
      <Content value={description} />
    </p>
  {/if}
  {#if children}
    <div data-ui="empty-state.content" class={recipe.part("content", classes?.content)}>
      {@render children()}
    </div>
  {/if}
  {#if actions}
    <div data-ui="empty-state.actions" class={recipe.part("actions", classes?.actions)}>
      {@render actions()}
    </div>
  {/if}
</div>
