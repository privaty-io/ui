<!-- Internal. The list in the popup of a chooser: the options under their group labels, each
     with its mark, its icon, its label and its description, or the consumer's own content.
     Then the loading row and the message for an empty list, which are no options. Focus is
     never on a row: the element that has it says which row is active. -->
<script lang="ts" generics="V extends OptionValue, O extends OptionItem<OptionValue>">
  import { getUiConfig } from "../config/context.svelte.js";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { itemRecipe } from "../theme/recipes.js";
  import { labelPieces } from "./filter.js";
  import type { OptionListProps } from "./listbox.js";
  import type { CollectionItem } from "./options.js";
  import type { OptionItem, OptionValue } from "./types.js";

  const {
    name,
    list,
    sections,
    recipe,
    classes,
    size,
    sheet,
    multiple = false,
    selected,
    query,
    option,
    empty,
    emptyText,
    quiet = false,
    loading,
    loadingText,
    labelledBy,
    label,
    focusable,
    onchoose,
    onkeydown,
  }: OptionListProps<V, O> = $props();

  const config = getUiConfig();
  const item = useRecipe(itemRecipe);
</script>

{#snippet row(entry: CollectionItem<V, O>)}
  {@const chosen = selected(entry)}
  {@const active = list.isActive(entry)}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus (the
       keyboard is on the element that has focus, which names this row as its active one) -->
  <div
    id={list.optionId(entry)}
    role="option"
    aria-selected={chosen}
    aria-disabled={entry.disabled ? "true" : undefined}
    data-ui="{name}.option"
    data-active={active ? "" : undefined}
    data-roomy={sheet ? "" : undefined}
    class={item.root({ size }, recipe.part("option", classes?.option))}
    onpointermove={(event) => {
      list.hover(entry, event);
    }}
    onclick={() => {
      if (!entry.disabled) onchoose(entry);
    }}
  >
    <span
      data-ui="{name}.option-check"
      data-checked={chosen ? "" : undefined}
      aria-hidden="true"
      class={item.part("indicator", recipe.part("optionCheck", classes?.optionCheck))}
    >
      {#if chosen}<Icon icon={config.icons.check} />{/if}
    </span>
    {#if option}
      <span class="min-w-0 flex-1">
        {@render option({
          option: entry.option,
          selected: chosen,
          active,
          disabled: entry.disabled,
          query,
        })}
      </span>
    {:else}
      {#if entry.option.icon}<Icon icon={entry.option.icon} class={item.part("icon")} />{/if}
      <span class="flex min-w-0 flex-1 flex-col">
        <span class={item.part("label")}
          >{#each labelPieces(entry.option.label, query) as piece, index (index)}{#if piece.match}<mark
                >{piece.text}</mark
              >{:else}{piece.text}{/if}{/each}</span
        >
        {#if entry.option.description !== undefined}
          <span class={item.part("description")}>{entry.option.description}</span>
        {/if}
      </span>
    {/if}
  </div>
{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_tabindex (in a sheet the list is what the keyboard is
     on, and it says which row is active) -->
<div
  id={list.id}
  role="listbox"
  aria-labelledby={label === undefined ? labelledBy : undefined}
  aria-label={label}
  aria-multiselectable={multiple ? "true" : undefined}
  aria-activedescendant={focusable ? list.activeId : undefined}
  tabindex={focusable ? 0 : undefined}
  data-ui="{name}.listbox"
  data-sheet={sheet ? "" : undefined}
  data-keyboard={list.keyboard ? "" : undefined}
  class={recipe.part("listbox", classes?.listbox)}
  {onkeydown}
>
  {#each sections as section (section.index)}
    {#if section.label === undefined}
      {#each section.items as entry (entry.key)}{@render row(entry)}{/each}
    {:else}
      <div
        role="group"
        aria-labelledby="{list.id}-group-{section.index}"
        data-ui="{name}.group"
        class={recipe.part("group", classes?.group)}
      >
        <div
          id="{list.id}-group-{section.index}"
          data-ui="{name}.group-label"
          class={recipe.part("groupLabel", classes?.groupLabel)}
        >
          {section.label}
        </div>
        {#each section.items as entry (entry.key)}{@render row(entry)}{/each}
      </div>
    {/if}
  {/each}
</div>
{#if loading}
  <div
    data-ui="{name}.loading"
    data-sheet={sheet ? "" : undefined}
    class={recipe.part("loading", classes?.loading)}
  >
    <Icon icon={config.icons.spinner} class="animate-spin motion-reduce:animate-none" />
    {loadingText}
  </div>
{:else if list.items.length === 0 && !quiet}
  <div
    data-ui="{name}.empty"
    data-sheet={sheet ? "" : undefined}
    class={recipe.part("empty", classes?.empty)}
  >
    {#if empty}{@render empty({ query })}{:else}{emptyText}{/if}
  </div>
{/if}
