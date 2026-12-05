<!-- Internal. The search field at the top of a chooser's popup. It is the element the keyboard
     is on while the popup is open, so it carries the combobox wiring: which list it controls
     and which row is active. It belongs to no form: it has no name, and Enter is the list's. -->
<script lang="ts" generics="V extends OptionValue, O extends OptionItem<OptionValue>">
  import { getUiConfig } from "../config/context.svelte.js";
  import ControlButton from "../field/control-button.svelte";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { controlRecipe } from "../theme/recipes.js";
  import type { ChooserSearchProps } from "./listbox.js";
  import type { OptionItem, OptionValue } from "./types.js";

  let {
    name,
    list,
    recipe,
    classes,
    size,
    value,
    label,
    labelledBy,
    clear,
    onquery,
    onkeydown,
    ref = $bindable(),
  }: ChooserSearchProps<V, O> = $props();

  const config = getUiConfig();
  const box = useRecipe(controlRecipe);
</script>

<div
  data-ui="{name}.search-box"
  class={box.root({ size }, recipe.part("searchBox", classes?.searchBox))}
>
  <span data-icon="" class={box.part("leading")}><Icon icon={config.icons.search} /></span>
  <input
    bind:this={ref}
    data-ui="{name}.search"
    type="text"
    inputmode="search"
    enterkeyhint="done"
    autocomplete="off"
    autocapitalize="none"
    spellcheck="false"
    role="combobox"
    aria-label={labelledBy === undefined ? label : undefined}
    aria-labelledby={labelledBy}
    aria-autocomplete="list"
    aria-expanded="true"
    aria-controls={list.id}
    aria-activedescendant={list.activeId}
    {value}
    class={box.part("input", recipe.part("search", classes?.search))}
    oninput={(event) => {
      onquery(event.currentTarget.value);
    }}
    {onkeydown}
  />
  {#if clear ? clear.shown : value !== ""}
    <!-- Not a tab stop: with a keyboard, text is cleared by deleting it. -->
    <ControlButton
      name="{name}.search-clear"
      icon="close"
      class={recipe.part("searchClear", classes?.searchClear)}
      tabindex={-1}
      aria-label={clear?.label ?? config.labels.searchInput.clear}
      onclick={() => {
        if (clear) clear.run();
        else onquery("");
        ref?.focus();
      }}
    />
  {/if}
</div>
