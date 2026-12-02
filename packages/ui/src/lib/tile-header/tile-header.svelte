<script lang="ts">
  import { useDefaults } from "../config/use-defaults.js";
  import Content from "../internal/content.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { tileHeaderRecipe } from "../theme/recipes.js";
  import { getTileContext } from "../tile/context.js";
  import type { TileHeaderProps } from "./types.js";

  let {
    title,
    description,
    actions,
    headingLevel,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: TileHeaderProps = $props();

  const uid = $props.id();
  const tile = getTileContext();
  const defaults = useDefaults("TileHeader", ["headingLevel"]);
  const recipe = useRecipe(tileHeaderRecipe);

  const titleId = $derived(`${rest.id ?? uid}-title`);
  const level = $derived(headingLevel ?? defaults()?.headingLevel ?? tile?.headingLevel ?? 2);

  // After mount: a header's markup comes after its tile's opening tag, so a server cannot put
  // the reference there for a header written by hand.
  $effect(() => tile?.registerHeader(titleId));
</script>

<div
  data-ui="tile-header"
  {...rest}
  bind:this={ref}
  class={recipe.root(undefined, [tile?.headerClass, className])}
>
  <svelte:element
    this={`h${level}`}
    id={titleId}
    data-ui="tile-header.title"
    class={recipe.part("title", classes?.title)}
  >
    <Content value={title} />
  </svelte:element>
  {#if actions}
    <div data-ui="tile-header.actions" class={recipe.part("actions", classes?.actions)}>
      {@render actions()}
    </div>
  {/if}
  {#if description !== undefined}
    <p data-ui="tile-header.description" class={recipe.part("description", classes?.description)}>
      <Content value={description} />
    </p>
  {/if}
</div>
