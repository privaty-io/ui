<script lang="ts">
  import { DEV } from "esm-env";
  import ButtonContent from "../button/button-content.svelte";
  import { Busy } from "../button/busy.svelte.js";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { buttonRecipe, iconButtonRecipe, pressableRecipe } from "../theme/recipes.js";
  import TooltipHint from "../tooltip/tooltip-hint.svelte";
  import type { IconButtonProps } from "./types.js";

  let {
    icon,
    label,
    tooltip: tooltipProp,
    variant: variantProp,
    tone: toneProp,
    size: sizeProp,
    type: typeProp,
    loading,
    onclick,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: IconButtonProps = $props();

  const config = getUiConfig();
  // The component's own hold on its element. `ref` is the consumer's: left unbound, it is reset
  // whenever props spread onto the component change.
  let element = $state<HTMLButtonElement | null>(null);

  const defaults = useDefaults("IconButton", ["variant", "tone", "size", "type", "tooltip"]);
  const recipe = useRecipe(pressableRecipe, buttonRecipe, iconButtonRecipe);
  const busy = new Busy({
    loading: () => loading,
    element: () => element,
    label: () => config.labels.button.loading,
  });

  const variant = $derived(variantProp ?? defaults()?.variant ?? "ghost");
  const tone = $derived(toneProp ?? defaults()?.tone ?? "neutral");
  const size = $derived(sizeProp ?? defaults()?.size);
  const type = $derived(typeProp ?? defaults()?.type ?? "button");
  const hinted = $derived(tooltipProp ?? defaults()?.tooltip ?? true);

  function part(name: "icon" | "label" | "trailingIcon" | "spinner"): string {
    return recipe.part(name, name === "icon" || name === "spinner" ? classes?.[name] : undefined);
  }

  $effect(() => {
    if (DEV && label.trim() === "") {
      console.warn("[@privaty/ui] IconButton: the label is empty. It is the button's only name.");
    }
  });
</script>

<button
  data-ui="icon-button"
  {type}
  aria-label={label}
  {...rest}
  bind:this={
    () => element,
    (node) => {
      element = node;
      ref = node;
    }
  }
  data-variant={variant}
  data-tone={tone}
  data-size={size}
  data-loading={busy.active ? "" : undefined}
  aria-busy={busy.active ? "true" : rest["aria-busy"]}
  aria-disabled={busy.active ? "true" : rest["aria-disabled"]}
  class={recipe.root({ size, variant, tone }, className)}
  onclick={(event) => busy.click(event, onclick)}
>
  <ButtonContent name="icon-button" {part} {icon} spinner={busy.spinner} />
</button>
<!-- The label again, for those who see the icon and do not know it. It is the name already, so
     the bubble is wired to nothing. -->
{#if hinted}
  <TooltipHint target={element} content={label} disabled={rest.disabled === true} />
{/if}
