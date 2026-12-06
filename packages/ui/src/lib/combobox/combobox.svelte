<script lang="ts" generics="E">
  import { untrack } from "svelte";
  import ChooserPopup from "../collection/chooser-popup.svelte";
  import { type CollectionItem, normalizeOptions } from "../collection/options.js";
  import type { OptionOf, OptionValueOf } from "../collection/types.js";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import ControlButton from "../field/control-button.svelte";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { comboboxRecipe, controlRecipe, fieldRecipe } from "../theme/recipes.js";
  import { Combo } from "./combo.svelte.js";
  import type { ComboboxProps } from "./types.js";

  type V = OptionValueOf<E>;
  type O = OptionOf<E>;

  let {
    options,
    value = $bindable(),
    defaultValue,
    query: queryProp = $bindable(),
    freeText = false,
    name,
    form,
    placeholder,
    icon,
    leading,
    clearable: clearableProp,
    filter,
    loading = false,
    open: openProp = $bindable(),
    placement,
    offset,
    flip,
    shift,
    viewportPadding,
    matchAnchorWidth,
    presentation,
    closeOnEscape,
    closeOnOutsidePress,
    closeOnFocusOut,
    keepMounted,
    option,
    empty,
    footer,
    onvaluechange,
    onvaluecommit,
    onopenchange,
    onquerychange,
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
    class: className,
    classes,
    ref = $bindable(),
    onpointerdown,
    onclick,
    oninput,
    onbeforeinput,
    onkeydown,
    ...rest
  }: ComboboxProps<E> = $props();
  const query = $derived(queryProp ?? "");
  const open = $derived(openProp ?? false);

  const uid = $props.id();
  const config = getUiConfig();
  const labels = $derived(config.labels.combobox);
  const defaults = useDefaults("Combobox", [
    "labelPlacement",
    "size",
    "clearable",
    "placement",
    "offset",
    "closeOnEscape",
    "closeOnOutsidePress",
    "closeOnFocusOut",
    "keepMounted",
  ]);
  const recipe = useRecipe(fieldRecipe, comboboxRecipe);
  const box = useRecipe(controlRecipe);
  let input = $state<HTMLInputElement | null>(null);
  // A press that began on the field. A label passes its click on, which opens nothing.
  let pressed = false;

  const collection = $derived(normalizeOptions(options, "Combobox"));
  const chosen = $derived(value ?? null);
  const mounted = untrack(() => chosen);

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
    "aria-label": rest["aria-label"],
    "aria-labelledby": rest["aria-labelledby"],
    "aria-describedby": rest["aria-describedby"],
    defaults: defaults(),
    filled: query !== "",
    placeholder,
    // The box is never taken for empty while its list is open, wherever focus is.
    alwaysFloated: open || leading !== undefined,
  });
  const field = new FieldState({
    component: "Combobox",
    uid,
    kind: () => "box",
    labelable: true,
    text: true,
    input: () => fieldInput,
  });
  const usable = $derived(!field.disabled && !field.readonly);
  const clearable = $derived(clearableProp ?? defaults()?.clearable ?? !field.required);
  const canClear = $derived(clearable && usable && (query !== "" || chosen !== null));
  const showsClear = $derived(clearable && field.tools && (query !== "" || chosen !== null));

  const combo = new Combo<V, O>({
    uid,
    id: () => field.id,
    collection: () => collection,
    usable: () => usable,
    value: () => chosen,
    set: (next) => {
      value = next;
    },
    commit: (next: V | null, item: CollectionItem<V, O> | null) => {
      if (next === chosen) return;
      value = next;
      onvaluechange?.(next, { option: item?.option ?? null });
      onvaluecommit?.(next, { option: item?.option ?? null });
    },
    resetTarget: () => (defaultValue === undefined ? mounted : defaultValue),
    query: () => query,
    writeQuery: (next) => {
      queryProp = next;
    },
    onquerychange: () => onquerychange,
    freeText: () => freeText,
    clearable: () => clearable,
    filter: () => filter,
    loading: () => loading,
    matches: () => labels.matches,
    restored: () => (text) => labels.restored(field.name(), text),
    input: () => input,
    root: () => field.root,
    presentation: () => presentation,
    open: () => open,
    write: (next) => {
      openProp = next;
    },
    onopenchange: () => onopenchange,
    closeOnEscape: () => closeOnEscape ?? defaults()?.closeOnEscape,
    closeOnOutsidePress: () => closeOnOutsidePress ?? defaults()?.closeOnOutsidePress,
    closeOnFocusOut: () => closeOnFocusOut ?? defaults()?.closeOnFocusOut,
    keepMounted: () => keepMounted ?? defaults()?.keepMounted,
  });
  const { overlay, list } = combo;

  // Only what is in the page: a server renders no list, whatever `open` says.
  const listed = $derived(combo.sheet ? combo.popupId : list.id);
  const controls = $derived(open && overlay.mounted ? listed : undefined);
  // What names the list and the sheet's field: the label, or what the consumer named it by.
  const named = $derived.by(() => {
    if (label !== undefined) return field.labelId;
    const by = rest["aria-labelledby"];
    return by === null ? undefined : by;
  });

  /** Moves focus to the input. */
  export function focus(): void {
    input?.focus();
  }
</script>

{#snippet control()}
  {#if leading || icon}
    <span
      data-ui="combobox.leading"
      data-icon={leading ? undefined : ""}
      class={box.part("leading", recipe.part("leading", classes?.leading))}
    >
      {#if leading}{@render leading()}{:else if icon}<Icon {icon} />{/if}
    </span>
  {/if}
  <input
    data-ui="combobox.input"
    type="text"
    autocomplete="off"
    autocapitalize="none"
    spellcheck="false"
    {form}
    {...rest}
    {...overlay.triggerProps}
    bind:this={
      () => input,
      (node) => {
        input = node;
        ref = node;
      }
    }
    {...field.controlProps}
    role="combobox"
    aria-autocomplete="list"
    aria-haspopup={combo.compact ? "dialog" : "listbox"}
    aria-controls={controls}
    aria-activedescendant={open && !combo.sheet ? list.activeId : undefined}
    aria-keyshortcuts="Alt+ArrowDown"
    inputmode={combo.compact ? "none" : rest.inputmode}
    value={query}
    class={box.part("input", recipe.part("input", classes?.input))}
    onpointerdown={(event) => {
      onpointerdown?.(event);
      pressed = true;
    }}
    onclick={(event) => {
      onclick?.(event);
      if (pressed && usable) combo.press();
      pressed = false;
    }}
    oninput={(event) => {
      oninput?.(event);
      combo.edited(event.currentTarget.value);
    }}
    onbeforeinput={(event) => {
      onbeforeinput?.(event);
      combo.guard(event);
    }}
    onkeydown={(event) => {
      onkeydown?.(event);
      combo.fieldKey(event);
    }}
  />
  {#if showsClear}
    <!-- Not a tab stop: with a keyboard, the field is cleared by deleting its text. -->
    <ControlButton
      name="combobox.clear"
      icon="close"
      tabindex={-1}
      aria-label={labels.clear}
      class={recipe.part("clear", classes?.clear)}
      onclick={() => {
        if (canClear) combo.clear();
      }}
    />
  {/if}
  <!-- Not a tab stop either: the list opens for an arrow key, and for what is typed. -->
  <ControlButton
    name="combobox.chevron"
    icon="chevronDown"
    tabindex={-1}
    aria-label={labels.open}
    aria-expanded={open}
    aria-controls={controls}
    disabled={!field.tools}
    class={recipe.part("chevron", classes?.chevron)}
    onclick={combo.toggle}
  />
{/snippet}

{#snippet foot()}
  {@render footer?.({
    query,
    close: () => {
      overlay.request(false, "close-button");
    },
  })}
{/snippet}

{#snippet popup()}
  <ChooserPopup
    chooser={combo}
    name="combobox"
    title={label}
    labelledBy={named}
    label={label === undefined ? (rest["aria-label"] ?? undefined) : undefined}
    {recipe}
    {classes}
    size={field.size}
    selected={(item) => item.key === chosen}
    {query}
    narrowedBy={combo.narrowedBy}
    quiet={freeText}
    searchLabelledBy={named}
    searchClear={{ label: labels.clear, shown: canClear, run: combo.clear }}
    {loading}
    labels={{ ...labels, search: rest["aria-label"] ?? "" }}
    {option}
    {empty}
    footer={footer ? foot : undefined}
    placement={placement ?? defaults()?.placement}
    offset={offset ?? defaults()?.offset}
    {flip}
    {shift}
    {viewportPadding}
    {matchAnchorWidth}
  />
{/snippet}

<FieldFrame
  name="combobox"
  {field}
  {recipe}
  class={className}
  {classes}
  attributes={{
    "data-icon": icon && !leading ? "" : undefined,
    "data-open": open ? "" : undefined,
  }}
  {control}
  aside={popup}
  submit={{ name, value: chosen === null ? "" : String(chosen), form }}
/>
