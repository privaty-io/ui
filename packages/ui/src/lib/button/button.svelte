<script lang="ts">
  import { DEV } from "esm-env";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { buttonRecipe, pressableRecipe } from "../theme/recipes.js";
  import ButtonContent from "./button-content.svelte";
  import { Busy } from "./busy.svelte.js";
  import type { ButtonProps } from "./types.js";

  let {
    variant: variantProp,
    tone: toneProp,
    size: sizeProp,
    type: typeProp,
    loading,
    icon,
    trailingIcon,
    children,
    onclick,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: ButtonProps = $props();

  const config = getUiConfig();
  // The component's own hold on its element. `ref` is the consumer's: left unbound, it is reset
  // whenever props spread onto the component change.
  let element = $state<HTMLButtonElement | null>(null);

  const defaults = useDefaults("Button", ["variant", "tone", "size", "type"]);
  const recipe = useRecipe(pressableRecipe, buttonRecipe);
  const busy = new Busy({
    loading: () => loading,
    element: () => element,
    label: () => config.labels.button.loading,
  });

  const variant = $derived(variantProp ?? defaults()?.variant ?? "secondary");
  const tone = $derived(toneProp ?? defaults()?.tone ?? "neutral");
  const size = $derived(sizeProp ?? defaults()?.size);
  const type = $derived(typeProp ?? defaults()?.type ?? "button");

  $effect(() => {
    if (DEV && !element?.textContent.trim() && !rest["aria-label"] && !rest["aria-labelledby"]) {
      console.warn("[@privaty/ui] Button: no label. Give it children, or an aria-label.");
    }
  });
</script>

<button
  data-ui="button"
  {type}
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
  <ButtonContent
    name="button"
    part={(part) => recipe.part(part, classes?.[part])}
    {icon}
    {trailingIcon}
    spinner={busy.spinner}
    {children}
  />
</button>
