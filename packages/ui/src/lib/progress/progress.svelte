<script lang="ts">
  import { DEV } from "esm-env";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import Content from "../internal/content.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { progressRecipe } from "../theme/recipes.js";
  import type { ProgressProps } from "./types.js";

  let {
    variant: variantProp,
    value,
    max: maxProp,
    label,
    labelPlacement: labelPlacementProp,
    showValue: showValueProp,
    formatValue: formatValueProp,
    tone: toneProp,
    size: sizeProp,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: ProgressProps = $props();

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("Progress", [
    "variant",
    "tone",
    "size",
    "labelPlacement",
    "showValue",
    "formatValue",
  ]);
  const recipe = useRecipe(progressRecipe);

  const variant = $derived(variantProp ?? defaults()?.variant ?? "bar");
  const tone = $derived(toneProp ?? defaults()?.tone ?? "accent");
  const size = $derived(sizeProp ?? defaults()?.size ?? "md");
  const labelPlacement = $derived(labelPlacementProp ?? defaults()?.labelPlacement ?? "top");
  const showValue = $derived(showValueProp ?? defaults()?.showValue ?? false);

  const max = $derived(maxProp !== undefined && maxProp > 0 ? maxProp : 100);
  // Null while the length is unknown.
  const current = $derived(
    typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(0, value)) : null,
  );
  const percent = $derived(
    new Intl.NumberFormat(config.locale, { style: "percent", maximumFractionDigits: 0 }),
  );
  function formatted(amount: number): string {
    const format = formatValueProp ?? defaults()?.formatValue;
    return format ? format(amount, max) : percent.format(amount / max);
  }
  const text = $derived(current === null ? undefined : formatted(current));

  const labelId = $derived(label === undefined ? undefined : `${uid}-label`);

  $effect(() => {
    if (!DEV) return;
    if (label === undefined && !rest["aria-label"] && !rest["aria-labelledby"]) {
      console.warn(
        "[@privaty/ui] Progress: no name. Give it a label, an aria-label or an aria-labelledby.",
      );
    }
    if (maxProp !== undefined && !(maxProp > 0)) {
      console.warn("[@privaty/ui] Progress: max has to be greater than 0. 100 is used instead.");
    }
  });
</script>

{#snippet valueText()}
  {#if showValue && text !== undefined}
    <span data-ui="progress.value" class={recipe.part("value", classes?.value)}>{text}</span>
  {/if}
{/snippet}

<div
  data-ui="progress"
  data-variant={variant}
  data-tone={tone}
  data-size={size}
  data-complete={current === max ? "" : undefined}
  class={recipe.root({ variant, size, tone }, className)}
>
  {#if label !== undefined}
    <span
      id={labelId}
      data-ui="progress.label"
      class={recipe.part("label", [labelPlacement === "hidden" && "sr-only", classes?.label])}
    >
      <Content value={label} />
    </span>
  {/if}
  {#if variant !== "circle"}
    {@render valueText()}
  {/if}
  <!-- Without aria-valuenow the role means "unknown", and the recipe draws the moving form. -->
  <div
    data-ui="progress.track"
    aria-labelledby={labelId}
    {...rest}
    bind:this={ref}
    role="progressbar"
    aria-valuemin={0}
    aria-valuemax={max}
    aria-valuenow={current ?? undefined}
    aria-valuetext={text}
    style:--ui-progress-fraction={current === null ? undefined : current / max}
    class={recipe.part("track", classes?.track)}
  >
    {#if variant === "circle"}
      <!-- Turned a quarter back, so the arc starts at the top. -->
      <svg aria-hidden="true" class="size-full -rotate-90 overflow-visible">
        <circle
          data-ui="progress.ring"
          cx="50%"
          cy="50%"
          class={recipe.part("ring", classes?.ring)}
        />
        <circle
          data-ui="progress.indicator"
          cx="50%"
          cy="50%"
          pathLength="1"
          class={recipe.part("indicator", classes?.indicator)}
        />
      </svg>
      {@render valueText()}
    {:else}
      <div data-ui="progress.indicator" class={recipe.part("indicator", classes?.indicator)}></div>
    {/if}
  </div>
</div>
