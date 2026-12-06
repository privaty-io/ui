<script lang="ts" generics="E">
  import { untrack } from "svelte";
  import { announce } from "../announcer/announcer.js";
  import Button from "../button/button.svelte";
  import { Chooser } from "../collection/chooser.svelte.js";
  import ChooserPopup from "../collection/chooser-popup.svelte";
  import { type CollectionItem, normalizeOptions } from "../collection/options.js";
  import type { OptionOf, OptionValueOf } from "../collection/types.js";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import ControlButton from "../field/control-button.svelte";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import { handleChoiceReset, owningForm } from "../field/form-reset.svelte.js";
  import { targetOf } from "../field/target.js";
  import { focusQuietly } from "../focus-scope/focus.js";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { controlRecipe, fieldRecipe, multiSelectRecipe } from "../theme/recipes.js";
  import Truncate from "../truncate/truncate.svelte";
  import MultiSelectTags from "./multi-select-tags.svelte";
  import type { MultiSelectAction, MultiSelectProps } from "./types.js";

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
    closeOnSelect,
    keepMounted,
    option,
    tag,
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
  }: MultiSelectProps<E> = $props();
  const query = $derived(queryProp ?? "");
  const open = $derived(openProp ?? false);

  const uid = $props.id();
  const config = getUiConfig();
  const labels = $derived(config.labels.multiSelect);
  const defaults = useDefaults("MultiSelect", [
    "labelPlacement",
    "size",
    "clearable",
    "searchable",
    "placement",
    "offset",
    "closeOnEscape",
    "closeOnOutsidePress",
    "closeOnFocusOut",
    "closeOnSelect",
    "keepMounted",
  ]);
  const recipe = useRecipe(fieldRecipe, multiSelectRecipe);
  const box = useRecipe(controlRecipe);
  let trigger = $state<HTMLElement | null>(null);

  const collection = $derived(normalizeOptions(options, "MultiSelect"));
  const chosen = $derived<readonly V[]>(value ?? []);
  const held = $derived(new Set(chosen));
  const byValue = $derived(new Map(collection.items.map((item) => [item.key, item])));
  // In the order they were chosen. A value that matches no option is kept, and has no tag: its
  // option may come.
  const tags = $derived(chosen.map((key) => byValue.get(key)).filter((item) => item !== undefined));
  const mounted = untrack(() => [...chosen]);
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
    filled: tags.length > 0,
    // The box is never taken for empty while its list is open, wherever focus is.
    alwaysFloated: open || leading !== undefined,
  });
  const field = new FieldState({
    component: "MultiSelect",
    uid,
    kind: () => "box",
    // A button with a search field, which a label's `for` names. A `<div>` without one.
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
  const clearable = $derived(clearableProp ?? defaults()?.clearable ?? true);
  const canClear = $derived(clearable && chosen.length > 0 && usable);
  const showsClear = $derived(clearable && chosen.length > 0 && field.tools);
  const valueId = $derived(`${field.id}-value`);
  const readonlyId = $derived(`${field.id}-readonly`);

  function write(next: V[], item: CollectionItem<V, O> | null, action: MultiSelectAction): void {
    value = next;
    const detail = { option: item?.option ?? null, action };
    onvaluechange?.(next, detail);
    onvaluecommit?.(next, detail);
  }

  function toggle(item: CollectionItem<V, O>): void {
    if (held.has(item.key)) {
      write(
        chosen.filter((key) => key !== item.key),
        item,
        "deselect",
      );
    } else {
      write([...chosen, item.key], item, "select");
    }
  }

  // From the box: a tag's button, or Backspace. The list says what it holds by itself, and the
  // box does not, so how many are left is said.
  function remove(item: CollectionItem<V, O>): void {
    if (!usable) return;
    const next = chosen.filter((key) => key !== item.key);
    write(next, item, "deselect");
    announce(labels.selected(next.length));
  }

  function clear(): void {
    if (!canClear) return;
    write([], null, "clear");
    announce(labels.selected(0));
  }

  const chooser = new Chooser<V, O>({
    id: () => field.id,
    collection: () => collection,
    usable: () => usable,
    multiple: () => true,
    // The first of the chosen, in the order of the list.
    from: () => collection.items.find((item) => held.has(item.key))?.key ?? null,
    choose: (item) => {
      toggle(item);
      if (closeOnSelect ?? defaults()?.closeOnSelect ?? false) chooser.close("select");
    },
    // Backspace takes the last tag away, as it does the last character of a text.
    erase: (key) => {
      const last = tags.at(-1);
      if (key === "Backspace" && last) remove(last);
    },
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
      value = [...(defaultValue ?? mounted)];
    },
  });

  // A button has no value, and a label would replace its content as its name: with a search
  // field the trigger is named by the field's label and by what is chosen, in that order.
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
  {#if leading || icon}
    <span
      data-ui="multi-select.leading"
      data-icon={leading ? undefined : ""}
      class={box.part("leading", recipe.part("leading", classes?.leading))}
    >
      {#if leading}{@render leading()}{:else if icon}<Icon {icon} />{/if}
    </span>
  {/if}
  <!-- A `<div>` without a search field, as the trigger of `Select` is, and for its reason. -->
  <svelte:element
    this={searchable ? "button" : "div"}
    data-ui="multi-select.trigger"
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
    aria-keyshortcuts={tags.length > 0 && usable ? "Backspace" : undefined}
    disabled={searchable ? field.disabled : undefined}
    data-filled={tags.length > 0 ? "" : undefined}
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
    {#if tags.length === 0 && field.floated}
      <span
        data-ui="multi-select.placeholder"
        class={recipe.part("placeholder", classes?.placeholder)}
      >
        <Truncate tooltip={false}>{placeholder ?? labels.placeholder}</Truncate>
      </span>
    {/if}
    <!-- What is chosen, for whoever does not see the tags: all of it, also what the count
         stands for. -->
    <span id={valueId} class="sr-only">{tags.map((item) => item.text).join(", ")}</span>
    {#if searchable && field.readonly}
      <span id={readonlyId} class="sr-only">{labels.readonly}</span>
    {/if}
  </svelte:element>
  {#if tags.length > 0}
    <MultiSelectTags
      items={tags}
      size={field.size}
      removable={field.tools}
      labelledBy={label === undefined ? undefined : field.labelId}
      {tag}
      {recipe}
      {classes}
      onremove={(item) => {
        remove(item);
        if (trigger) focusQuietly(trigger);
      }}
    />
  {/if}
  {#if showsClear}
    <!-- Not a tab stop: with a keyboard, Backspace takes one away after the other. -->
    <ControlButton
      name="multi-select.clear"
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
    data-ui="multi-select.chevron"
    class={recipe.part("chevron", classes?.chevron)}
  />
{/snippet}

{#snippet clearAction()}
  <Button
    data-ui="multi-select.clear-action"
    variant="ghost"
    class={recipe.part("clearAction", classes?.clearAction)}
    onclick={() => {
      clear();
      // The action goes with what it cleared, and focus would go with it.
      const next = chooser.search ?? targetOf(document, list.id);
      if (next) focusQuietly(next);
    }}
  >
    {labels.clear}
  </Button>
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
    name="multi-select"
    title={label}
    labelledBy={label === undefined ? (rest["aria-labelledby"] ?? undefined) : field.labelId}
    label={label === undefined ? (rest["aria-label"] ?? undefined) : undefined}
    {recipe}
    {classes}
    size={field.size}
    multiple
    selected={(item) => held.has(item.key)}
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
  name="multi-select"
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
  submit={{ name, value: chosen.map(String), form }}
/>
