<!-- Internal. The frame every form control is built in: label, marker, control, error and
     description, drawn from the control's `FieldState`. `Field` is its public face. -->
<script lang="ts">
  import { getUiConfig } from "../config/context.svelte.js";
  import Content from "../internal/content.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { controlRecipe } from "../theme/recipes.js";
  import { pressBox, pressLabel } from "./target.js";
  import type { FieldFrameProps, FieldSubmit } from "./types.js";

  let {
    name,
    field,
    recipe,
    class: className,
    classes,
    attributes,
    axes,
    controlAttributes,
    control,
    aside,
    submit,
    ref = $bindable(),
  }: FieldFrameProps = $props();

  const config = getUiConfig();
  const boxRecipe = useRecipe(controlRecipe);

  const box = $derived(field.kind === "box");
  const controlClass = $derived(recipe.part("control", classes?.control));
  // One hidden input for each value of each name that is given.
  const submitted = $derived(
    (Array.isArray(submit) ? submit : submit ? [submit] : []).flatMap((entry: FieldSubmit) =>
      entry.name === undefined
        ? []
        : (typeof entry.value === "string" ? [entry.value] : entry.value).map((value) => ({
            name: entry.name,
            value,
            form: entry.form,
          })),
    ),
  );
</script>

<div
  data-ui={name}
  {...attributes}
  bind:this={
    () => field.root,
    (node) => {
      field.root = node;
      ref = node;
    }
  }
  data-field={field.uid}
  data-label-placement={field.placement}
  data-filled={field.input.filled ? "" : undefined}
  data-floated={field.placement === "floating" && field.floated ? "" : undefined}
  data-invalid={field.invalid ? "" : undefined}
  data-disabled={field.disabled ? "" : undefined}
  data-readonly={field.shownReadonly ? "" : undefined}
  data-required={field.required ? "" : undefined}
  data-size={field.size}
  class={recipe.root(
    { variant: field.kind, placement: field.placement, size: field.size, ...axes },
    className,
  )}
>
  {#if field.input.label !== undefined}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions
         (a label is pressed with a pointer; the keyboard reaches the control itself) -->
    <label
      bind:this={field.label}
      id={field.labelId}
      for={field.labelFor}
      data-ui="field.label"
      class={recipe.part("label", classes?.label)}
      onclick={(event) => {
        pressLabel(event, event.currentTarget, field.target);
      }}
    >
      <Content value={field.input.label} />{#if field.marker}<span
          data-ui="field.marker"
          aria-hidden={field.marker === "required" ? "true" : undefined}
          class={recipe.part("marker", classes?.marker)}
          >{field.marker === "required"
            ? config.labels.field.required
            : config.labels.field.optional}</span
        >{/if}{#if field.requiredInName}<span data-ui="field.required-text" class="sr-only"
          >{" "}{config.labels.field.requiredText}</span
        >{/if}
    </label>
  {/if}
  <!-- svelte-ignore a11y_no_static_element_interactions (the same press a label takes: it only
       moves focus to the control, which the keyboard reaches by itself) -->
  <div
    {...controlAttributes}
    data-ui="{name}.control"
    class={box ? boxRecipe.root({ size: field.size }, controlClass) : controlClass}
    onmousedown={box && !field.disabled
      ? (event) => {
          pressBox(event, event.currentTarget, field.target);
        }
      : undefined}
    onfocusin={() => {
      field.focused = true;
    }}
    onfocusout={(event) => {
      const next = event.relatedTarget;
      field.focused = next instanceof Node && event.currentTarget.contains(next);
    }}
  >
    {@render control()}
  </div>
  {#each submitted as entry, index (index)}
    <input
      type="hidden"
      name={entry.name}
      value={entry.value}
      form={entry.form}
      disabled={field.disabled}
    />
  {/each}
  {#if aside}{@render aside()}{/if}
  {#if field.errors.length > 1}
    <ul id={field.errorId} data-ui="field.error" class={recipe.part("error", classes?.error)}>
      {#each field.errors as message, index (index)}
        <li>{message}</li>
      {/each}
    </ul>
  {:else if field.errors.length === 1}
    <div id={field.errorId} data-ui="field.error" class={recipe.part("error", classes?.error)}>
      {field.errors[0]}
    </div>
  {/if}
  {#if field.input.description !== undefined}
    <div
      id={field.descriptionId}
      data-ui="field.description"
      class={recipe.part("description", classes?.description)}
    >
      <Content value={field.input.description} />
    </div>
  {/if}
</div>
