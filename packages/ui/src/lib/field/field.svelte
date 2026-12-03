<script lang="ts">
  import { useDefaults } from "../config/use-defaults.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { fieldRecipe } from "../theme/recipes.js";
  import FieldFrame from "./field-frame.svelte";
  import { FieldState } from "./field-state.svelte.js";
  import type { FieldProps } from "./types.js";

  let {
    label,
    labelPlacement,
    description,
    error,
    invalid,
    required,
    disabled,
    readonly,
    size,
    id,
    variant: variantProp,
    filled,
    children,
    class: className,
    classes,
    ref = $bindable(),
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
    ...rest
  }: FieldProps = $props();

  const uid = $props.id();
  const defaults = useDefaults("Field", ["variant", "labelPlacement", "size"]);
  const recipe = useRecipe(fieldRecipe);

  const variant = $derived(variantProp ?? defaults()?.variant ?? "plain");
  const fieldInput = $derived({
    label,
    labelPlacement,
    description,
    error,
    invalid,
    required,
    disabled,
    readonly,
    size,
    id,
    // They describe the control, so that is where they go: through the snippet's `props`.
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
    defaults: defaults(),
    filled,
  });
  const field = new FieldState({
    component: "Field",
    uid,
    kind: () => (variant === "box" ? "box" : "plain"),
    // What the consumer renders is not known, so the control is always named both ways.
    labelable: "unknown",
    input: () => fieldInput,
  });

  /** Moves focus to the element that received the snippet's `props`. */
  export function focus(): void {
    field.target?.focus();
  }
</script>

{#snippet control()}
  {@render children({
    props: field.controlProps,
    invalid: field.invalid,
    required: field.required,
    disabled: field.disabled,
    readonly: field.readonly,
    floated: field.floated,
  })}
{/snippet}

<FieldFrame
  name="field"
  {field}
  {recipe}
  class={className}
  {classes}
  attributes={{ ...rest, "data-variant": variant }}
  {control}
  bind:ref
/>
