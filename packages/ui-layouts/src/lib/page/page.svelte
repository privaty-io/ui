<script lang="ts">
  import { scrollEdges, Tile } from "@privaty/ui";
  import { useDefaults, useRecipe } from "@privaty/ui/recipes";
  import { useMainId } from "../frame/context.js";
  import { warnOfMains } from "../internal/mains.svelte.js";
  import { warn } from "../internal/warn.js";
  import PageHeader from "../page-header/page-header.svelte";
  import { pageRecipe } from "../theme/recipes.js";
  import type { PageProps } from "./types.js";

  let {
    title,
    description,
    actions,
    scroll: scrollProp,
    bare = false,
    variant,
    flush,
    children,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: PageProps = $props();

  const uid = $props.id();
  const defaults = useDefaults("Page", ["scroll"]);
  const recipe = useRecipe(pageRecipe);
  const mainId = useMainId();

  const scroll = $derived(scrollProp ?? defaults()?.scroll ?? "content");
  const headerId = `${uid}-header`;
  // A surface that scrolls and holds nothing to stop at is a stop itself, or the keyboard
  // could not scroll it. It is the main landmark already, and needs no other name for that.
  const stop = $derived(scroll === "content" && scrollEdges("vertical", {}));

  warnOfMains("Page");
  $effect(() => {
    if (title === undefined && (description !== undefined || actions !== undefined)) {
      warn("Page", "description and actions need a title to sit beside.");
    }
  });
</script>

{#snippet header()}
  {#if title !== undefined}
    <PageHeader
      id={headerId}
      {title}
      {description}
      {actions}
      class={recipe.part("header", classes?.header)}
    />
  {/if}
{/snippet}

{#if bare}
  <div
    data-ui="page"
    aria-labelledby={title === undefined ? undefined : `${headerId}-title`}
    {...rest}
    role={rest.role ?? "main"}
    id={rest.id ?? mainId()}
    bind:this={ref}
    data-scroll={scroll}
    data-bare=""
    class={recipe.root(undefined, className)}
    {@attach stop}
  >
    {@render header()}
    {@render children()}
  </div>
{:else}
  <Tile
    data-ui="page"
    aria-labelledby={title === undefined ? undefined : `${headerId}-title`}
    {...rest}
    role={rest.role ?? "main"}
    id={rest.id ?? mainId()}
    {variant}
    {flush}
    bind:ref
    data-scroll={scroll}
    class={recipe.root(undefined, className)}
    {@attach stop}
  >
    {@render header()}
    <div data-ui="page.content" class={recipe.part("content", classes?.content)}>
      {@render children()}
    </div>
  </Tile>
{/if}
