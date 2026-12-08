<script lang="ts">
  import { scrollEdges, Tile, TileHeader } from "@privaty/ui";
  import { useDefaults, useRecipe } from "@privaty/ui/recipes";
  import { useMainId } from "../frame/context.js";
  import { warnOfMains } from "../internal/mains.svelte.js";
  import { warn } from "../internal/warn.js";
  import { centeredPageRecipe } from "../theme/recipes.js";
  import type { CenteredPageProps } from "./types.js";

  let {
    title,
    description,
    size: sizeProp,
    children,
    footer,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: CenteredPageProps = $props();

  const uid = $props.id();
  const defaults = useDefaults("CenteredPage", ["size"]);
  const recipe = useRecipe(centeredPageRecipe);
  const mainId = useMainId();

  const size = $derived(sizeProp ?? defaults()?.size ?? "md");
  const headerId = `${uid}-header`;
  const cardId = $derived(rest.id ?? mainId());
  // What the root is named by while it is a tab stop: the card's title, or the card where it
  // has a label and no title. A card with neither leaves the root without a name.
  const labelled = $derived(typeof rest["aria-label"] === "string");
  const namedBy = $derived(
    title === undefined ? (labelled ? cardId : undefined) : `${headerId}-title`,
  );

  warnOfMains("CenteredPage");
  $effect(() => {
    if (title === undefined && description !== undefined) {
      warn("CenteredPage", "a description needs a title to sit under.");
    }
  });
</script>

<!-- The root scrolls a card that is taller than the space. With nothing in the card to stop
     at, the root is a stop itself, as a group named by the card. -->
<div
  data-ui="centered-page"
  data-size={size}
  class={recipe.root({ size }, className)}
  {@attach scrollEdges("vertical", { labelledBy: namedBy })}
>
  <div data-ui="centered-page.column" class={recipe.part("column", classes?.column)}>
    <Tile
      data-ui="centered-page.card"
      aria-labelledby={title === undefined ? undefined : `${headerId}-title`}
      {...rest}
      role={rest.role ?? "main"}
      id={cardId}
      bind:ref
      class={recipe.part("card", classes?.card)}
    >
      {#if title !== undefined}
        <!-- A header written into a tile names it once it is in the page. The card is named
             here, so that it is in the server's markup too. -->
        <TileHeader
          id={headerId}
          {title}
          {description}
          headingLevel={1}
          class={recipe.part("header", classes?.header)}
          classes={{ title: recipe.part("title", classes?.title) }}
        />
      {/if}
      {@render children()}
    </Tile>
    {#if footer}
      <div data-ui="centered-page.footer" class={recipe.part("footer", classes?.footer)}>
        {@render footer()}
      </div>
    {/if}
  </div>
</div>
