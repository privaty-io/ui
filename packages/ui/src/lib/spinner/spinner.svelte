<script lang="ts">
  import { onMount } from "svelte";
  import { announce } from "../announcer/announcer.js";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { spinnerRecipe } from "../theme/recipes.js";
  import type { SpinnerProps } from "./types.js";

  let {
    label,
    size: sizeProp,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: SpinnerProps = $props();

  const config = getUiConfig();
  const defaults = useDefaults("Spinner", ["size"]);
  const recipe = useRecipe(spinnerRecipe);

  const size = $derived(sizeProp ?? defaults()?.size);
  const text = $derived(label ?? config.labels.spinner.label);
  const decorative = $derived(rest["aria-hidden"] === true || rest["aria-hidden"] === "true");

  // Once, when it appears. A live region of its own would not be announced reliably.
  onMount(() => {
    if (!decorative) announce(text);
  });
</script>

<span
  data-ui="spinner"
  {...rest}
  bind:this={ref}
  data-size={size}
  class={recipe.root({ size }, className)}
>
  <Icon icon="spinner" data-ui="spinner.icon" class={recipe.part("icon", classes?.icon)} />
  {#if !decorative}
    <span data-ui="spinner.label" class={recipe.part("label", classes?.label)}>{text}</span>
  {/if}
</span>
