<script lang="ts">
  import {
    EmptyState,
    getUiConfig,
    getUiViewport,
    IconButton,
    Link,
    scrollEdges,
    Tile,
    TileHeader,
    watchModality,
  } from "@privaty/ui";
  import { useRecipe } from "@privaty/ui/recipes";
  import { tick, untrack } from "svelte";
  import { layoutLabels } from "../config.js";
  import { useMainId } from "../frame/context.js";
  import { warnOfMains } from "../internal/mains.svelte.js";
  import { listDetailPageRecipe } from "../theme/recipes.js";
  import { fallenFrom } from "../internal/fallen.svelte.js";
  import { focusPane } from "../internal/focus.js";
  import type { ListDetailPageProps } from "./types.js";

  let {
    open: openProp = $bindable(),
    listTitle,
    detailTitle,
    backHref,
    list,
    detail,
    empty,
    onopenchange,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: ListDetailPageProps = $props();

  const config = getUiConfig();
  const viewport = getUiViewport();
  const recipe = useRecipe(listDetailPageRecipe);
  const mainId = useMainId();

  const open = $derived(openProp ?? false);
  const labels = $derived(layoutLabels(config).listDetailPage);

  let listPane: HTMLElement | null | undefined = $state();
  let detailPane: HTMLElement | null | undefined = $state();

  function back(): void {
    if (!open) return;
    openProp = false;
    if (!(openProp ?? false)) onopenchange?.(false, { reason: "back" });
  }

  // Where one pane shows at a time, the focus goes with the view: to the detail as it opens,
  // and back to the entry that had it. What had the focus is asked before the page changes:
  // a pane that stops taking input loses it.
  let was = untrack(() => open);
  let origin: HTMLElement | null = null;
  $effect.pre(() => {
    const now = open;
    if (now === was) return;
    was = now;
    if (!untrack(() => viewport.compact)) return;
    if (now) {
      const active = document.activeElement;
      origin = active instanceof HTMLElement && listPane?.contains(active) === true ? active : null;
    }
    void tick().then(() => {
      if (now) focusPane(detailPane);
      else focusPane(listPane, origin);
    });
  });

  // A viewport that becomes compact hides a pane, and that one may hold the focus.
  const fallen = { list: fallenFrom(() => listPane), detail: fallenFrom(() => detailPane) };
  let wide = untrack(() => !viewport.compact);
  $effect.pre(() => {
    const now = !viewport.compact;
    if (now === wide) return;
    wide = now;
    if (now) return;
    const shows = untrack(() => open);
    const hidden = shows ? listPane : detailPane;
    const active = document.activeElement;
    const dropped = shows ? fallen.list.take() : fallen.detail.take();
    if (!dropped && (!hidden || active === null || !hidden.contains(active))) return;
    void tick().then(() => {
      focusPane(shows ? detailPane : listPane);
    });
  });

  // A pane that is given the focus shows a ring after a key, and none after a press.
  $effect(() => {
    watchModality();
  });

  warnOfMains("ListDetailPage");
  const stop = scrollEdges("vertical", {});
</script>

<div
  data-ui="list-detail-page"
  {...rest}
  role={rest.role ?? "main"}
  id={rest.id ?? mainId()}
  bind:this={ref}
  data-open={open ? "" : undefined}
  class={recipe.root(undefined, className)}
>
  <Tile
    data-ui="list-detail-page.list"
    title={listTitle}
    headingLevel={1}
    aria-label={listTitle === undefined ? labels.list : undefined}
    inert={viewport.compact && open}
    bind:ref={listPane}
    class={recipe.part("list", classes?.list)}
    {@attach stop}
  >
    {@render list()}
  </Tile>
  <Tile
    data-ui="list-detail-page.detail"
    aria-label={open && detailTitle !== undefined ? undefined : labels.detail}
    inert={viewport.compact && !open}
    bind:ref={detailPane}
    class={recipe.part("detail", classes?.detail)}
    {@attach stop}
  >
    {#if open}
      <div data-ui="list-detail-page.header" class={recipe.part("header", classes?.header)}>
        {#if backHref === undefined}
          <IconButton
            data-ui="list-detail-page.back"
            icon={config.icons.chevronLeft}
            label={labels.back}
            size="sm"
            class={recipe.part("back", classes?.back)}
            onclick={back}
          />
        {:else}
          <Link
            data-ui="list-detail-page.back"
            href={backHref}
            variant="ghost"
            size="sm"
            icon={config.icons.chevronLeft}
            aria-label={labels.back}
            class={recipe.part("back", classes?.back)}
          />
        {/if}
        {#if detailTitle !== undefined}
          <TileHeader
            title={detailTitle}
            headingLevel={2}
            class={recipe.part("title", classes?.title)}
          />
        {/if}
      </div>
      {@render detail({ close: back })}
    {:else}
      <div data-ui="list-detail-page.empty" class={recipe.part("empty", classes?.empty)}>
        {#if empty}{@render empty()}{:else}<EmptyState title={labels.empty} />{/if}
      </div>
    {/if}
  </Tile>
</div>
