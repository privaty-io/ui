<!-- Internal. The options of a `CheckboxGroup` or a `RadioGroup`: one `<label>` each, holding
     the mark the group draws, then the option's icon, label and description, or the consumer's
     own content. Options of a group stand under the group's label. -->
<script lang="ts" generics="V extends OptionValue, O extends OptionItem<OptionValue>">
  import Icon from "../icon/icon.svelte";
  import { choiceId, type ChoiceListProps } from "./choice.js";
  import type { CollectionItem } from "./options.js";
  import type { OptionItem, OptionValue } from "./types.js";

  const {
    name,
    id,
    sections,
    part,
    classes,
    selected,
    disabled,
    option,
    mark,
  }: ChoiceListProps<V, O> = $props();
</script>

{#snippet row(item: CollectionItem<V, O>)}
  {@const inputId = choiceId(id, item.index)}
  {@const described = !option && item.option.description !== undefined}
  <label data-ui="{name}.item" class={part("item", classes?.item)}>
    <!-- The input is named by the label part alone. The `<label>` holds the description too,
         which would otherwise be read as part of the name and again as the description. -->
    {@render mark({
      item,
      id: inputId,
      labelledBy: `${inputId}-label`,
      describedBy: described ? `${inputId}-description` : undefined,
    })}
    {#if option}
      <span
        id="{inputId}-label"
        data-ui="{name}.item-label"
        class={part("itemLabel", classes?.itemLabel)}
      >
        {@render option({
          option: item.option,
          selected: selected(item),
          disabled: disabled(item),
        })}
      </span>
    {:else}
      {#if item.option.icon}
        <Icon
          icon={item.option.icon}
          data-ui="{name}.item-icon"
          class={part("itemIcon", classes?.itemIcon)}
        />
      {/if}
      <span
        id="{inputId}-label"
        data-ui="{name}.item-label"
        class={part("itemLabel", classes?.itemLabel)}>{item.option.label}</span
      >
      {#if described}
        <span
          id="{inputId}-description"
          data-ui="{name}.item-description"
          class={part("itemDescription", classes?.itemDescription)}>{item.option.description}</span
        >
      {/if}
    {/if}
  </label>
{/snippet}

{#each sections as section (section.index)}
  {#if section.label === undefined}
    {#each section.items as item (item.key)}{@render row(item)}{/each}
  {:else}
    <div
      role="group"
      aria-labelledby="{id}-group-{section.index}"
      data-ui="{name}.group"
      class={part("group", classes?.group)}
    >
      <div
        id="{id}-group-{section.index}"
        data-ui="{name}.group-label"
        class={part("groupLabel", classes?.groupLabel)}
      >
        {section.label}
      </div>
      {#each section.items as item (item.key)}{@render row(item)}{/each}
    </div>
  {/if}
{/each}
