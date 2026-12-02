<script lang="ts">
  import { DEV } from "esm-env";
  import ButtonContent from "../button/button-content.svelte";
  import { Busy } from "../button/busy.svelte.js";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { buttonRecipe, pressableRecipe, toggleButtonRecipe } from "../theme/recipes.js";
  import type { ToggleButtonProps } from "./types.js";

  let {
    pressed = $bindable(),
    onpressedchange,
    children,
    icon,
    trailingIcon,
    label,
    // The tooltip arrives with the Tooltip component. Until then the label is the name only.
    tooltip: _tooltip,
    variant: variantProp,
    tone: toneProp,
    size: sizeProp,
    loading,
    onclick,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: ToggleButtonProps = $props();

  const config = getUiConfig();
  // The component's own hold on its element. `ref` is the consumer's: left unbound, it is reset
  // whenever props spread onto the component change.
  let element = $state<HTMLButtonElement | null>(null);

  const defaults = useDefaults("ToggleButton", ["variant", "tone", "size", "tooltip"]);
  const recipe = useRecipe(pressableRecipe, buttonRecipe, toggleButtonRecipe);
  const busy = new Busy({
    loading: () => loading,
    element: () => element,
    label: () => config.labels.button.loading,
  });

  const variant = $derived(variantProp ?? defaults()?.variant ?? "secondary");
  const tone = $derived(toneProp ?? defaults()?.tone ?? "neutral");
  const size = $derived(sizeProp ?? defaults()?.size);
  const iconOnly = $derived(children === undefined);

  function toggle(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }): void {
    if (!busy.click(event, onclick)) return;
    const next = pressed !== true;
    pressed = next;
    onpressedchange?.(next, {});
  }

  $effect(() => {
    if (!DEV) return;
    if (!children && !label?.trim()) {
      console.warn(
        "[@privaty/ui] ToggleButton: no name. Give it children, or an icon with a label.",
      );
    }
    if (children && label !== undefined) {
      console.warn("[@privaty/ui] ToggleButton: label is ignored when there are children.");
    }
  });
</script>

<button
  data-ui="toggle-button"
  aria-label={iconOnly ? label : undefined}
  {...rest}
  bind:this={
    () => element,
    (node) => {
      element = node;
      ref = node;
    }
  }
  type="button"
  data-variant={variant}
  data-tone={tone}
  data-size={size}
  data-icon-only={iconOnly ? "" : undefined}
  data-loading={busy.active ? "" : undefined}
  aria-pressed={pressed === true}
  aria-busy={busy.active ? "true" : rest["aria-busy"]}
  aria-disabled={busy.active ? "true" : rest["aria-disabled"]}
  class={recipe.root({ size, variant, tone }, className)}
  onclick={toggle}
>
  <ButtonContent
    name="toggle-button"
    part={(part) => recipe.part(part, classes?.[part])}
    {icon}
    {trailingIcon}
    spinner={busy.spinner}
    {children}
  />
</button>
