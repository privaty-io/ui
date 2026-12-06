<script lang="ts">
  import { DEV } from "esm-env";
  import { useDefaults } from "../config/use-defaults.js";
  import { lockOf, readFieldContext, setFieldContext } from "../field/context.svelte.js";
  import Content from "../internal/content.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { fieldsetRecipe } from "../theme/recipes.js";
  import type { FieldsetProps } from "./types.js";

  let {
    label,
    description,
    disabled = false,
    readonly,
    size: sizeProp,
    labelPlacement: labelPlacementProp,
    marker: markerProp,
    children,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: FieldsetProps = $props();

  const uid = $props.id();
  const defaults = useDefaults("Fieldset", ["size", "labelPlacement", "marker"]);
  const recipe = useRecipe(fieldsetRecipe);
  const around = readFieldContext();

  const size = $derived(sizeProp ?? defaults()?.size);
  const descriptionId = $derived(`${rest.id ?? uid}-description`);
  const describedBy = $derived(
    [rest["aria-describedby"], description === undefined ? undefined : descriptionId]
      .filter(Boolean)
      .join(" ") || undefined,
  );

  setFieldContext(() => ({
    disabled,
    readonly,
    size,
    labelPlacement: labelPlacementProp ?? defaults()?.labelPlacement,
    marker: markerProp ?? defaults()?.marker,
  }));

  $effect(() => {
    if (DEV && label === undefined && !rest["aria-label"] && !rest["aria-labelledby"]) {
      console.warn(
        "[@privaty/ui] Fieldset: no name. Give it a label, or an aria-label or aria-labelledby.",
      );
    }
  });
</script>

<fieldset
  data-ui="fieldset"
  {...rest}
  bind:this={ref}
  {disabled}
  aria-describedby={describedBy}
  data-disabled={disabled || around().disabled === true ? "" : undefined}
  data-readonly={lockOf(readonly, around().readonly) === true ? "" : undefined}
  data-size={size}
  class={recipe.root(undefined, className)}
>
  {#if label !== undefined}
    <legend data-ui="fieldset.legend" class={recipe.part("legend", classes?.legend)}>
      <Content value={label} />
    </legend>
  {/if}
  {#if description !== undefined}
    <div
      id={descriptionId}
      data-ui="fieldset.description"
      class={recipe.part("description", classes?.description)}
    >
      <Content value={description} />
    </div>
  {/if}
  <div data-ui="fieldset.content" class={recipe.part("content", classes?.content)}>
    {@render children()}
  </div>
</fieldset>
