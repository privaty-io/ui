<script lang="ts">
  import { getUiConfig, IconButton } from "@privaty/ui";
  import { useDefaults, useRecipe } from "@privaty/ui/recipes";
  import { layoutLabels } from "../config.js";
  import { warn } from "../internal/warn.js";
  import { sidebarScope } from "../sidebar-page/context.js";
  import { sidebarToggleRecipe } from "../theme/recipes.js";
  import ToggleIcon from "./toggle-icon.svelte";
  import type { SidebarToggleProps } from "./types.js";

  let {
    showOn: showOnProp,
    label,
    variant,
    tone,
    size,
    tooltip,
    onclick,
    class: className,
    ref = $bindable(),
    ...rest
  }: SidebarToggleProps = $props();

  const config = getUiConfig();
  const defaults = useDefaults("SidebarToggle", ["showOn", "variant", "tone", "size", "tooltip"]);
  const recipe = useRecipe(sidebarToggleRecipe);
  const scope = sidebarScope();

  const showOn = $derived(showOnProp ?? defaults()?.showOn ?? "always");
  // A page whose sidebar is never a rail has nothing to toggle on a large screen.
  const shown = $derived.by(() => {
    if (scope?.collapsible !== false) return showOn;
    return showOn === "wide" ? undefined : "compact";
  });
  // What a press does where the button is seen. One that every viewport shows goes by the
  // viewport, which is a large one until the page has hydrated.
  const opens = $derived(shown === "compact" || (shown === "always" && scope?.compact === true));
  const expanded = $derived(opens ? scope?.open === true : scope?.collapsed === false);
  const names = $derived(layoutLabels(config).sidebarToggle);
  const name = $derived.by(() => {
    if (label !== undefined) return label;
    if (opens && !expanded) return names.open;
    return expanded ? names.collapse : names.expand;
  });
  const controls = $derived.by(() => {
    if (!opens) return scope?.sidebarId;
    return expanded ? scope?.drawerId : undefined;
  });

  $effect(() => {
    if (!scope) warn("SidebarToggle", "it stands in no SidebarPage, and renders nothing.");
  });
  $effect(() => scope?.register(shown === "always" || shown === "compact"));

  const press: typeof onclick = (event) => {
    onclick?.(event);
    if (event.defaultPrevented) return;
    // Safari focuses nothing for a press on a button, and the drawer returns the focus to
    // what had it.
    event.currentTarget.focus({ preventScroll: true });
    scope?.toggle();
  };
</script>

{#if scope && shown !== undefined}
  <IconButton
    data-ui="sidebar-toggle"
    {...rest}
    icon={ToggleIcon}
    label={name}
    variant={variant ?? defaults()?.variant}
    tone={tone ?? defaults()?.tone}
    size={size ?? defaults()?.size}
    tooltip={tooltip ?? defaults()?.tooltip}
    bind:ref
    data-show-on={shown}
    aria-expanded={expanded}
    aria-controls={controls}
    class={recipe.root(undefined, className)}
    onclick={press}
  />
{/if}
