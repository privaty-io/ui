<script lang="ts">
  import { getUiConfig, Link } from "@privaty/ui";
  import { useRecipe } from "@privaty/ui/recipes";
  import { DEV } from "esm-env";
  import { layoutLabels } from "../config.js";
  import Content from "../internal/content.svelte";
  import { standsUnder, watchRow } from "../internal/row.js";
  import { warn } from "../internal/warn.js";
  import { pageHeaderRecipe } from "../theme/recipes.js";
  import type { PageHeaderProps } from "./types.js";

  let {
    title,
    description,
    backHref,
    backLabel,
    breadcrumbs,
    leading,
    actions,
    children,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: PageHeaderProps = $props();

  const uid = $props.id();
  const config = getUiConfig();
  const recipe = useRecipe(pageHeaderRecipe);

  const titleId = $derived(`${rest.id ?? uid}-title`);

  // The component's own hold on its element. `ref` is the consumer's.
  let element = $state<HTMLDivElement | null>(null);
  // The row wraps by itself. What is measured is what it came to: the actions under the title.
  let stacked = $state(false);

  $effect(() => {
    const row = element;
    if (!row || !actions) {
      stacked = false;
      return;
    }
    return watchRow(row, () => {
      const heading = row.querySelector<HTMLElement>(':scope > [data-ui="page-header.heading"]');
      const end = row.querySelector<HTMLElement>(':scope > [data-ui="page-header.actions"]');
      stacked = heading !== null && end !== null && standsUnder(end, heading);
    });
  });

  $effect(() => {
    if (DEV && document.querySelectorAll('[data-ui="page-header"]').length > 1) {
      warn("PageHeader", "two of them are in the page, and so are two <h1>. A page has one.");
    }
  });
</script>

<div
  data-ui="page-header"
  {...rest}
  bind:this={
    () => element,
    (node) => {
      element = node;
      ref = node;
    }
  }
  data-stacked={stacked ? "" : undefined}
  data-back={backHref === undefined ? undefined : ""}
  class={recipe.root(undefined, className)}
>
  {#if breadcrumbs}
    <div data-ui="page-header.breadcrumbs" class={recipe.part("breadcrumbs", classes?.breadcrumbs)}>
      {@render breadcrumbs()}
    </div>
  {/if}
  {#if leading}
    <div data-ui="page-header.leading" class={recipe.part("leading", classes?.leading)}>
      {@render leading()}
    </div>
  {/if}
  {#if backHref !== undefined}
    <Link
      data-ui="page-header.back"
      href={backHref}
      variant="ghost"
      size="sm"
      icon={config.icons.chevronLeft}
      aria-label={backLabel ?? layoutLabels(config).pageHeader.back}
      class={recipe.part("back", classes?.back)}
    />
  {/if}
  <div data-ui="page-header.heading" class={recipe.part("heading", classes?.heading)}>
    <h1 id={titleId} data-ui="page-header.title" class={recipe.part("title", classes?.title)}>
      <Content value={title} />
    </h1>
    {#if description !== undefined}
      <p data-ui="page-header.description" class={recipe.part("description", classes?.description)}>
        <Content value={description} />
      </p>
    {/if}
  </div>
  {#if actions}
    <div data-ui="page-header.actions" class={recipe.part("actions", classes?.actions)}>
      {@render actions()}
    </div>
  {/if}
  {#if children}
    <div data-ui="page-header.content" class={recipe.part("content", classes?.content)}>
      {@render children()}
    </div>
  {/if}
</div>
