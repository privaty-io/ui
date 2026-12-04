<script lang="ts">
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { pressableRecipe, tagRecipe } from "../theme/recipes.js";
  import { inControl } from "./in-control.js";
  import type { TagProps } from "./types.js";

  let {
    children,
    icon,
    href,
    size: sizeProp,
    disabled = false,
    onremove,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: TagProps = $props();

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("Tag", ["size"]);
  const recipe = useRecipe(tagRecipe);
  const pressable = useRecipe(pressableRecipe);
  // In the box of a control the keyboard is the control's: it has a key for removing.
  const owned = inControl();

  const size = $derived(sizeProp ?? defaults()?.size);
  const labelId = $derived(`${rest.id ?? uid}-label`);
  // What the label is. Pressable, it is the target element in place of the root.
  const label = $derived.by(() => {
    if (href !== undefined) return "link";
    return rest.onclick ? "button" : "text";
  });
  const rootClass = $derived(recipe.root({ size }, className));
  const labelClass = $derived(recipe.part("label", classes?.label));

  function removeByKey(event: KeyboardEvent): void {
    if (event.key !== "Backspace" && event.key !== "Delete") return;
    event.preventDefault();
    onremove?.();
  }
</script>

{#snippet content()}
  {#if icon}
    <span data-ui="tag.icon" class={recipe.part("icon", classes?.icon)}><Icon {icon} /></span>
  {/if}
  {#if label === "link"}
    <a
      data-ui="tag.label"
      href={disabled ? undefined : href}
      role={disabled ? "link" : undefined}
      aria-disabled={disabled ? "true" : undefined}
      {...rest}
      bind:this={ref}
      id={labelId}
      class={pressable.root(undefined, labelClass)}
    >
      {@render children()}
    </a>
  {:else if label === "button"}
    <button
      data-ui="tag.label"
      type="button"
      {disabled}
      {...rest}
      bind:this={ref}
      id={labelId}
      class={pressable.root(undefined, labelClass)}
    >
      {@render children()}
    </button>
  {:else}
    <span id={labelId} data-ui="tag.label" class={labelClass}>{@render children()}</span>
  {/if}
  {#if onremove}
    <!-- Beside a pressable label, never inside it. Named by its own text and then the label's:
         "Remove Denmark", whatever the label snippet holds. -->
    <button
      type="button"
      data-ui="tag.remove"
      aria-labelledby="{uid}-remove {labelId}"
      tabindex={owned ? -1 : undefined}
      {disabled}
      class={pressable.root(undefined, recipe.part("remove", classes?.remove))}
      onclick={() => onremove?.()}
      onkeydown={removeByKey}
    >
      <span id="{uid}-remove" class={recipe.part("removeText")}>{config.labels.tag.remove}</span>
      <Icon icon="close" />
    </button>
  {/if}
{/snippet}

{#if label === "text"}
  <span
    data-ui="tag"
    {...rest}
    bind:this={ref}
    data-size={size}
    data-disabled={disabled ? "" : undefined}
    data-removable={onremove ? "" : undefined}
    class={rootClass}
  >
    {@render content()}
  </span>
{:else}
  <span
    data-ui="tag"
    data-size={size}
    data-disabled={disabled ? "" : undefined}
    data-removable={onremove ? "" : undefined}
    class={rootClass}
  >
    {@render content()}
  </span>
{/if}
