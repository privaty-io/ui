<script lang="ts">
  import { DEV } from "esm-env";
  import { untrack } from "svelte";
  import { useDefaults } from "../config/use-defaults.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { tileRecipe } from "../theme/recipes.js";
  import TileHeader from "../tile-header/tile-header.svelte";
  import { setTileContext } from "./context.js";
  import type { TileProps } from "./types.js";

  let {
    title,
    description,
    actions,
    variant: variantProp,
    headingLevel: headingLevelProp,
    flush: flushProp,
    children,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: TileProps = $props();

  const uid = $props.id();
  const defaults = useDefaults("Tile", ["variant", "headingLevel", "flush"]);
  const recipe = useRecipe(tileRecipe);

  const variant = $derived(variantProp ?? defaults()?.variant ?? "surface");
  const flush = $derived(flushProp ?? defaults()?.flush ?? false);
  const headingLevel = $derived(headingLevelProp ?? defaults()?.headingLevel);

  // The ids of the titles of headers written by hand, which say so once they are in the page. A
  // header rendered from `title` is known from the start, and so is in the server's markup.
  let registered = $state.raw<string[]>([]);
  const ownHeaderId = `${uid}-header`;
  const titleId = $derived(title === undefined ? registered[0] : `${ownHeaderId}-title`);

  const named = $derived(
    titleId !== undefined ||
      rest["aria-label"] !== undefined ||
      rest["aria-labelledby"] !== undefined,
  );

  setTileContext({
    // Called from a header's effect, which must not come to depend on what is read here.
    registerHeader: (id) =>
      untrack(() => {
        const extra = title === undefined ? registered.length > 0 : id !== `${ownHeaderId}-title`;
        if (DEV && extra) {
          console.warn(
            "[@privaty/ui] Tile: more than one TileHeader in the same tile. The first names it.",
          );
        }
        registered = [...registered, id];
        return () => {
          registered = untrack(() => registered).filter((other) => other !== id);
        };
      }),
    get headerClass() {
      return recipe.part("header", classes?.header);
    },
    get headingLevel() {
      return variant === "inset" ? 3 : 2;
    },
  });

  $effect(() => {
    if (DEV && title === undefined && (description !== undefined || actions !== undefined)) {
      console.warn("[@privaty/ui] Tile: description and actions need a title to sit beside.");
    }
  });
</script>

<!-- A named section is a region landmark. An inset tile is a box inside one, so it is a group. -->
<section
  data-ui="tile"
  role={variant === "inset" && named ? "group" : undefined}
  aria-labelledby={titleId}
  {...rest}
  bind:this={ref}
  data-variant={variant}
  data-flush={flush ? "" : undefined}
  class={recipe.root({ variant }, className)}
>
  {#if title !== undefined}
    <TileHeader id={ownHeaderId} {title} {description} {actions} {headingLevel} />
  {/if}
  {@render children()}
</section>
