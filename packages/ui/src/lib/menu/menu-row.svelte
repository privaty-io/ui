<!-- Internal. The row every kind of item is: an action, a link, a checkbox, a radio, and the
     row that opens a submenu. It has focus itself, and its kind says what a press does. -->
<script lang="ts">
  import { untrack } from "svelte";
  import { getUiConfig } from "../config/context.svelte.js";
  import Icon from "../icon/icon.svelte";
  import Content from "../internal/content.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { itemRecipe, menuItemRecipe } from "../theme/recipes.js";
  import type { MenuRowProps } from "./internal.js";

  let {
    level,
    role,
    label,
    checked,
    chevron = false,
    labelId: labelIdProp,
    icon,
    description,
    shortcut,
    tone = "neutral",
    disabled = false,
    textValue,
    trailing,
    onclick,
    onactivate,
    class: className,
    classes,
    ref = $bindable(),
    id: idProp,
    href,
    ...rest
  }: MenuRowProps = $props();

  const uid = $props.id();
  const config = getUiConfig();
  const recipe = useRecipe(itemRecipe, menuItemRecipe);

  const id = $derived(idProp ?? uid);
  const labelId = $derived(labelIdProp ?? `${id}-label`);
  // A disabled link is not a link.
  const link = $derived(href !== undefined && !disabled);
  let element = $state<HTMLElement | null>(null);
  const active = $derived(element !== null && level.active === element);

  // A row with a mark or an icon says so, and a row without leaves their room empty.
  const marked = $derived(checked !== undefined || icon !== undefined);
  $effect((): (() => void) | undefined => {
    if (!marked) return undefined;
    untrack(() => (level.marks += 1));
    return () => {
      level.marks -= 1;
    };
  });

  function press(event: MouseEvent): void {
    if (disabled) {
      event.preventDefault();
      return;
    }
    onclick?.(event);
    onactivate(event);
  }
</script>

<svelte:element
  this={link ? "a" : "div"}
  data-ui="menu-item"
  {...rest}
  bind:this={
    () => element,
    (node) => {
      element = node;
      ref = node;
    }
  }
  {id}
  href={link ? href : undefined}
  {role}
  tabindex={active ? 0 : -1}
  aria-checked={checked}
  aria-disabled={disabled ? "true" : undefined}
  aria-labelledby={labelId}
  aria-describedby={description === undefined ? rest["aria-describedby"] : `${id}-description`}
  data-tone={tone}
  data-active={active ? "" : undefined}
  data-roomy={level.root.sheet ? "" : undefined}
  data-text={textValue}
  class={recipe.root({ tone }, className)}
  onclick={press}
>
  {#if !marked && level.marks > 0}
    <span aria-hidden="true" class={recipe.part("indicator")}></span>
  {/if}
  {#if checked !== undefined}
    <span
      data-ui="menu-item.indicator"
      data-checked={checked ? "" : undefined}
      aria-hidden="true"
      class={recipe.part("indicator", classes?.indicator)}
    >
      {#if checked}<Icon icon={config.icons.check} />{/if}
    </span>
  {/if}
  {#if icon}
    <span data-ui="menu-item.icon" class={recipe.part("icon", classes?.icon)}>
      <Icon {icon} />
    </span>
  {/if}
  <span class="flex min-w-0 flex-1 flex-col">
    <span id={labelId} data-ui="menu-item.label" class={recipe.part("label", classes?.label)}>
      <Content value={label} />
    </span>
    {#if description !== undefined}
      <span
        id="{id}-description"
        data-ui="menu-item.description"
        class={recipe.part("description", classes?.description)}
      >
        <Content value={description} />
      </span>
    {/if}
  </span>
  {#if shortcut !== undefined}
    <span
      data-ui="menu-item.shortcut"
      aria-hidden="true"
      class={recipe.part("shortcut", classes?.shortcut)}
    >
      {shortcut}
    </span>
  {/if}
  {#if trailing}
    <span data-ui="menu-item.trailing" class={recipe.part("trailing", classes?.trailing)}>
      {@render trailing()}
    </span>
  {/if}
  {#if chevron}
    <span
      data-ui="menu-item.chevron"
      aria-hidden="true"
      class={recipe.part("chevron", classes?.chevron)}
    >
      <Icon icon={config.icons.chevronRight} />
    </span>
  {/if}
</svelte:element>
