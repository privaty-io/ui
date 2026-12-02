<script lang="ts">
  import { DEV } from "esm-env";
  import ButtonContent from "../button/button-content.svelte";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { buttonRecipe, linkRecipe, pressableRecipe } from "../theme/recipes.js";
  import type { LinkProps } from "./types.js";

  let {
    href,
    variant: variantProp,
    tone: toneProp,
    size: sizeProp,
    external = false,
    disabled = false,
    icon,
    trailingIcon,
    children,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: LinkProps = $props();

  const config = getUiConfig();
  const defaults = useDefaults("Link", ["variant", "tone", "size"]);
  const recipe = useRecipe(pressableRecipe, buttonRecipe, linkRecipe);

  const variant = $derived(variantProp ?? defaults()?.variant ?? "text");
  const tone = $derived(toneProp ?? defaults()?.tone ?? "neutral");
  const size = $derived(sizeProp ?? defaults()?.size);
  const iconOnly = $derived(icon !== undefined && children === undefined && variant !== "text");
  const trailing = $derived(
    trailingIcon ?? (external && !iconOnly ? config.icons.externalLink : undefined),
  );

  $effect(() => {
    if (!DEV) return;
    if (!children && !rest["aria-label"] && !rest["aria-labelledby"]) {
      console.warn("[@privaty/ui] Link: no name. Give it children, or an aria-label.");
    }
    if (href.trim() === "") {
      console.warn("[@privaty/ui] Link: the href is empty. A link that goes nowhere is a Button.");
    }
  });
</script>

<!-- An anchor has no disabled state. Without href it cannot be followed or focused, and the
     role keeps it a link for assistive technology. -->
<a
  data-ui="link"
  href={disabled ? undefined : href}
  role={disabled ? "link" : undefined}
  target={external ? "_blank" : undefined}
  rel={external ? "noopener noreferrer" : undefined}
  {...rest}
  bind:this={ref}
  data-variant={variant}
  data-tone={tone}
  data-size={size}
  data-external={external ? "" : undefined}
  data-icon-only={iconOnly ? "" : undefined}
  aria-disabled={disabled ? "true" : rest["aria-disabled"]}
  class={recipe.root({ size, variant, tone }, className)}
>
  <ButtonContent
    name="link"
    part={(part) => recipe.part(part, part === "spinner" ? undefined : classes?.[part])}
    {icon}
    trailingIcon={trailing}
    {children}
    after={external ? externalHint : undefined}
  />
</a>

{#snippet externalHint()}
  <!-- The comma is part of the name: "Documentation, opens in a new tab". -->
  <span data-ui="link.external-hint" class={recipe.part("externalHint", classes?.externalHint)}
    >, {config.labels.link.external}</span
  >
{/snippet}
