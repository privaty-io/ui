<script lang="ts">
  import {
    Badge,
    Button,
    focusQuietly,
    getUiConfig,
    Popover,
    SearchInput,
    setFieldContext,
    watchModality,
  } from "@privaty/ui";
  import { useDefaults, useRecipe } from "@privaty/ui/recipes";
  import { tick } from "svelte";
  import { queryIcons, queryLabels } from "../config.js";
  import { filterBarRecipe } from "../theme/recipes.js";
  import { offered } from "./controls.js";
  import FilterChip from "./filter-chip.svelte";
  import FilterEditor from "./filter-editor.svelte";
  import FilterPreset from "./filter-preset.svelte";
  import type { Wording } from "./text.js";
  import type { BarTools } from "./tools.js";
  import type { FilterBarProps } from "./types.js";

  let {
    queryState,
    fields: fieldsProp,
    fieldLabels,
    formatValue,
    search: searchProp,
    editorLabelPlacement,
    size: sizeProp,
    disabled = false,
    children,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: FilterBarProps = $props();

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("FilterBar", ["editorLabelPlacement", "size"]);
  const recipe = useRecipe(filterBarRecipe);

  const labels = $derived(queryLabels(config).filterBar);
  const icons = $derived(queryIcons(config));
  const size = $derived(sizeProp ?? defaults()?.size);
  const fields = $derived(offered(queryState.definition, fieldsProp));
  const wording: Wording = $derived({
    metadata: queryState.definition,
    labels,
    locale: config.locale,
    fieldLabels,
    formatValue,
  });
  const searched = $derived(searchProp !== false && queryState.searchFields.length > 0);
  const count = $derived(queryState.entries.length);
  // A name of the page's own takes the place of the label.
  const named = $derived(Boolean(rest["aria-label"] ?? rest["aria-labelledby"]));

  let root = $state<HTMLDivElement | null>(null);
  let add = $state<HTMLButtonElement | null>();
  // Which editor is open: the place of a chip, or the one for a new condition.
  let editing = $state<number | "new" | null>(null);

  const tools: BarTools = {
    get queryState() {
      return queryState;
    },
    get labels() {
      return labels;
    },
    get wording() {
      return wording;
    },
    get fields() {
      return fields;
    },
    get size() {
      return size;
    },
    get placement() {
      return editorLabelPlacement ?? defaults()?.editorLabelPlacement ?? "floating";
    },
    part: (name) => recipe.part(name, classes?.[name]),
  };

  // The size of the fields in the bar and in its editor. A default and no more: a field that
  // is given a size of its own keeps it.
  setFieldContext(() => ({ size }));

  $effect(() => {
    watchModality();
  });
  // A bar that is disabled has no editor open.
  $effect(() => {
    if (disabled) editing = null;
  });

  function toggle(which: number | "new", open: boolean): void {
    if (open) editing = which;
    else if (editing === which) editing = null;
  }

  function chipAt(index: number): HTMLElement | null {
    const chips = root?.querySelectorAll<HTMLElement>('[data-ui="filter-bar.chip"]');
    return chips?.item(index)?.querySelector<HTMLElement>("button:not([disabled])") ?? null;
  }

  // What was pressed is gone from the page, and the focus with it. It is given to what stands
  // nearest: a chip, the button that adds one, or else the first control of the bar.
  async function land(index: number | null): Promise<void> {
    await tick();
    const chip = index === null ? null : (chipAt(index) ?? chipAt(index - 1));
    const first = root?.querySelector<HTMLElement>("input:not([disabled]), button:not([disabled])");
    const target = chip ?? add ?? first;
    if (target) focusQuietly(target);
  }

  function remove(index: number): void {
    editing = null;
    queryState.removeEntry(index);
    void land(index);
  }

  function clear(): void {
    editing = null;
    queryState.clear();
    void land(null);
  }

  // A new condition starts where its value is typed. In a sheet it starts at the first
  // control: a keyboard that comes up with a sheet takes half of it. Which of the two the
  // editor is in is asked of the page, as the popover decided it when it opened.
  function firstValue(): HTMLElement | null {
    const value = document.querySelector<HTMLElement>(`[id="${CSS.escape(uid)}-value"]`);
    const surface = value?.closest<HTMLElement>("[data-presentation]");
    return surface?.dataset.presentation === "sheet" ? null : value;
  }
</script>

<div
  data-ui="filter-bar"
  {...rest}
  bind:this={
    () => root,
    (node) => {
      root = node;
      ref = node;
    }
  }
  role="group"
  aria-label={named ? rest["aria-label"] : labels.label}
  data-size={size}
  data-filtered={queryState.filtered ? "" : undefined}
  class={recipe.root(undefined, className)}
>
  {#if searched}
    <div data-ui="filter-bar.search" class={tools.part("search")}>
      <SearchInput {...queryState.search()} labelPlacement="hidden" {disabled} />
    </div>
  {/if}
  {#each queryState.presets as preset (preset.key)}
    <FilterPreset {tools} {preset} {disabled} />
  {/each}
  {#if count > 0}
    <ul data-ui="filter-bar.chips" aria-label={labels.conditions} class={tools.part("chips")}>
      {#each queryState.entries as entry, index (index)}
        <FilterChip
          {tools}
          {index}
          {entry}
          {disabled}
          open={editing === index}
          onopen={(open) => {
            toggle(index, open);
          }}
          onremove={() => {
            remove(index);
          }}
        />
      {/each}
    </ul>
  {/if}
  {#if fields.length > 0}
    <Popover
      title={labels.addTitle}
      placement="bottom-start"
      presentation="auto"
      initialFocus={firstValue}
      bind:open={
        () => editing === "new",
        (open) => {
          toggle("new", open);
        }
      }
    >
      {#snippet trigger({ props })}
        <Button
          data-ui="filter-bar.add"
          {...props}
          icon={icons.filter}
          {size}
          {disabled}
          class={tools.part("add")}
          bind:ref={add}
        >
          {labels.add}
          {#if count > 0}
            <!-- The list of chips says how many there are, where a reader enters it. -->
            <Badge data-ui="filter-bar.count" aria-hidden="true" class={tools.part("count")}>
              {count}
            </Badge>
          {/if}
        </Button>
      {/snippet}
      {#snippet children({ close })}
        <FilterEditor {tools} index={null} valueId="{uid}-value" {close} />
      {/snippet}
    </Popover>
  {/if}
  {#if queryState.filtered}
    <Button
      data-ui="filter-bar.clear"
      variant="text"
      {size}
      {disabled}
      class={tools.part("clear")}
      onclick={clear}
    >
      {labels.clear}
    </Button>
  {/if}
  {#if children}
    <div data-ui="filter-bar.extra" class={tools.part("extra")}>{@render children()}</div>
  {/if}
</div>
