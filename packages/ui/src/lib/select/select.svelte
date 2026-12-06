<script lang="ts" generics="E">
  import { untrack } from "svelte";
  import { Chooser } from "../collection/chooser.svelte.js";
  import ChooserPopup from "../collection/chooser-popup.svelte";
  import { type CollectionItem, normalizeOptions } from "../collection/options.js";
  import type { OptionOf, OptionValueOf } from "../collection/types.js";
  import Button from "../button/button.svelte";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import ControlButton from "../field/control-button.svelte";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import { handleChoiceReset, owningForm } from "../field/form-reset.svelte.js";
  import { focusQuietly } from "../focus-scope/focus.js";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { controlRecipe, fieldRecipe, selectRecipe } from "../theme/recipes.js";
  import Truncate from "../truncate/truncate.svelte";
  import type { SelectProps } from "./types.js";

  type V = OptionValueOf<E>;
  type O = OptionOf<E>;

  let {
    options,
    value = $bindable(),
    defaultValue,
    name,
    form,
    placeholder,
    icon,
    leading,
    clearable: clearableProp,
    searchable: searchableProp,
    query: queryProp = $bindable(),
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
    selection,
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
    onclick,
    onkeydown,
    onkeyup,
    ...rest
  }: SelectProps<E> = $props();
  const query = $derived(queryProp ?? "");
  const open = $derived(openProp ?? false);

  const uid = $props.id();
  const config = getUiConfig();
  const labels = $derived(config.labels.select);
  const defaults = useDefaults("Select", [
    "labelPlacement",
    "size",
    "clearable",
    "searchable",
    "placement",
    "offset",
    "closeOnEscape",
    "closeOnOutsidePress",
    "closeOnFocusOut",
    "keepMounted",
  ]);
  const recipe = useRecipe(fieldRecipe, selectRecipe);
  const box = useRecipe(controlRecipe);
  let trigger = $state<HTMLElement | null>(null);

  const collection = $derived(normalizeOptions(options, "Select"));
  const chosen = $derived(value ?? null);
  // A value that matches no option is kept, and shows as nothing chosen: its option may come.
  const selected = $derived(collection.items.find((item) => item.key === chosen));
  const mounted = untrack(() => chosen);
  const searchable = $derived(searchableProp ?? defaults()?.searchable ?? false);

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
    filled: selected !== undefined,
    // The box is never taken for empty while its list is open, wherever focus is.
    alwaysFloated: open || leading !== undefined,
  });
  const field = new FieldState({
    component: "Select",
    uid,
    kind: () => "box",
    // With a search field the trigger is a button, which a label's `for` names. Without one
    // it is a `<div>`, which the label names by id.
    get labelable() {
      return searchable;
    },
    // A button has no state for it: with a search field the trigger is one.
    get requiredInName() {
      return searchable;
    },
    input: () => fieldInput,
  });
  const usable = $derived(!field.disabled && !field.readonly);
  const clearable = $derived(clearableProp ?? defaults()?.clearable ?? !field.required);
  const canClear = $derived(clearable && chosen !== null && usable);
  const showsClear = $derived(clearable && chosen !== null && field.tools);
  const valueId = $derived(`${field.id}-value`);
  const readonlyId = $derived(`${field.id}-readonly`);

  function change(next: V | null, item: CollectionItem<V, O> | null): void {
    if (next === chosen) return;
    value = next;
    onvaluechange?.(next, { option: item?.option ?? null });
    onvaluecommit?.(next, { option: item?.option ?? null });
  }

  function clear(): void {
    if (canClear) change(null, null);
  }

  const chooser = new Chooser<V, O>({
    id: () => field.id,
    collection: () => collection,
    usable: () => usable,
    from: () => chosen,
    choose: (item) => {
      change(item.key, item);
      chooser.close("select");
    },
    erase: clear,
    searchable: () => searchable,
    query: () => query,
    writeQuery: (next) => {
      queryProp = next;
    },
    onquerychange: () => onquerychange,
    filter: () => filter,
    loading: () => loading,
    matches: () => labels.matches,
    footer: () => footer !== undefined,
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
  const { overlay, list } = chooser;

  handleChoiceReset({
    owner: () => owningForm(field.root, form ?? undefined),
    apply: () => {
      value = defaultValue === undefined ? mounted : defaultValue;
    },
  });

  // A button has no value, and a label would replace its content as its name: with a search
  // field the trigger is named by the field's label and by what it shows, in that order.
  const naming = $derived.by(() => {
    const group = field.groupProps;
    const self = group["aria-label"] === undefined ? undefined : field.id;
    const named = group["aria-labelledby"] ?? (label === undefined ? self : field.labelId);
    const ids = [named, valueId, field.readonly ? readonlyId : undefined];
    return ids.filter((part) => part !== undefined).join(" ");
  });

  // Only what is in the page: a server renders no list, whatever `open` says.
  const listed = $derived(searchable ? chooser.popupId : list.id);
  const controls = $derived(open && overlay.mounted ? listed : undefined);

  /** Moves focus to the trigger. */
  export function focus(): void {
    trigger?.focus();
  }
</script>

{#snippet control()}
  <!-- Without a search field the trigger is a `<div>` with the combobox role, not a button:
       VoiceOver reads the value of a `<button role="combobox">` cut short, after a comma. -->
  <svelte:element
    this={searchable ? "button" : "div"}
    data-ui="select.trigger"
    {...rest}
    {...overlay.triggerProps}
    bind:this={
      () => trigger,
      (node) => {
        trigger = node;
        ref = node;
      }
    }
    {...field.groupProps}
    type={searchable ? "button" : undefined}
    form={searchable ? form : undefined}
    role={searchable ? undefined : "combobox"}
    tabindex={searchable ? rest.tabindex : field.disabled ? undefined : (rest.tabindex ?? 0)}
    aria-haspopup={searchable ? "dialog" : "listbox"}
    aria-controls={controls}
    aria-activedescendant={open && !searchable && !chooser.sheet ? list.activeId : undefined}
    aria-labelledby={searchable ? naming : field.groupProps["aria-labelledby"]}
    aria-invalid={!searchable && field.invalid ? true : undefined}
    aria-required={!searchable && field.required ? true : undefined}
    aria-readonly={!searchable && field.readonly ? true : undefined}
    aria-disabled={!searchable && field.disabled ? true : undefined}
    aria-keyshortcuts={canClear ? "Backspace Delete" : undefined}
    disabled={searchable ? field.disabled : undefined}
    class={recipe.part("trigger", classes?.trigger)}
    onclick={(event: MouseEvent & { currentTarget: EventTarget & HTMLElement }) => {
      onclick?.(event);
      chooser.press();
    }}
    onkeydown={(event: KeyboardEvent & { currentTarget: EventTarget & HTMLElement }) => {
      onkeydown?.(event);
      chooser.triggerKey(event);
    }}
    onkeyup={(event: KeyboardEvent & { currentTarget: EventTarget & HTMLElement }) => {
      onkeyup?.(event);
      chooser.triggerKeyUp(event);
    }}
  >
    {#if leading || icon}
      <span
        data-ui="select.leading"
        data-icon={leading ? undefined : ""}
        class={box.part("leading", recipe.part("leading", classes?.leading))}
      >
        {#if leading}{@render leading()}{:else if icon}<Icon {icon} />{/if}
      </span>
    {/if}
    <span
      id={valueId}
      data-ui="select.value"
      data-placeholder={selected ? undefined : ""}
      class={recipe.part("value", classes?.value)}
    >
      {#if selected && selection}
        {@render selection({ option: selected.option })}
      {:else if selected}
        {#if selected.option.icon}<Icon icon={selected.option.icon} />{/if}
        <Truncate tooltip={!open}>{selected.text}</Truncate>
      {:else if field.floated}
        <Truncate tooltip={false}>{placeholder ?? labels.placeholder}</Truncate>
      {/if}
    </span>
    {#if searchable && field.readonly}
      <span id={readonlyId} class="sr-only">{labels.readonly}</span>
    {/if}
  </svelte:element>
  {#if showsClear}
    <!-- Not a tab stop: with a keyboard, Backspace and Delete on the trigger clear. -->
    <ControlButton
      name="select.clear"
      icon="close"
      tabindex={-1}
      aria-label={labels.clear}
      class={recipe.part("clear", classes?.clear)}
      onclick={() => {
        clear();
        if (trigger) focusQuietly(trigger);
      }}
    />
  {/if}
  <Icon
    icon={config.icons.chevronDown}
    data-ui="select.chevron"
    class={recipe.part("chevron", classes?.chevron)}
  />
{/snippet}

{#snippet clearAction()}
  {#if canClear}
    <Button
      data-ui="select.clear-action"
      variant="ghost"
      class={recipe.part("clearAction", classes?.clearAction)}
      onclick={() => {
        clear();
        chooser.close("select");
      }}
    >
      {labels.clearAction}
    </Button>
  {/if}
{/snippet}

{#snippet foot()}
  {@render footer?.({
    close: () => {
      chooser.close("close-button");
    },
  })}
{/snippet}

{#snippet popup()}
  <ChooserPopup
    {chooser}
    name="select"
    title={label}
    labelledBy={label === undefined ? (rest["aria-labelledby"] ?? undefined) : field.labelId}
    label={label === undefined ? (rest["aria-label"] ?? undefined) : undefined}
    {recipe}
    {classes}
    size={field.size}
    selected={(item) => item.key === chosen}
    {query}
    {loading}
    {labels}
    {option}
    {empty}
    action={canClear ? clearAction : undefined}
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
  name="select"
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
