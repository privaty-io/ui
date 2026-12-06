<script lang="ts">
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import ControlButton from "../field/control-button.svelte";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import { commitsWithEnter, TextEntry } from "../field/text-entry.svelte.js";
  import Icon from "../icon/icon.svelte";
  import { spinnerDelay } from "../internal/spinner-delay.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import Spinner from "../spinner/spinner.svelte";
  import { controlRecipe, fieldRecipe, searchInputRecipe } from "../theme/recipes.js";
  import type { SearchInputProps } from "./types.js";

  let {
    value = $bindable(),
    defaultValue,
    onvaluechange,
    onvaluecommit,
    icon,
    clearable: clearableProp,
    loading = false,
    leading,
    trailing,
    placeholder,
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
    oninput,
    onkeydown,
    ...rest
  }: SearchInputProps = $props();

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("SearchInput", ["labelPlacement", "size", "clearable"]);
  const recipe = useRecipe(fieldRecipe, searchInputRecipe);
  const box = useRecipe(controlRecipe);
  let input = $state<HTMLInputElement | null>(null);

  // svelte-ignore state_referenced_locally (the id it starts with is where the server put it)
  const entry = new TextEntry<"clear", "enter" | "clear">({
    uid,
    id,
    value: () => value,
    set: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
    element: () => input,
    onchange: (next, reason) => onvaluechange?.(next, { reason }),
    oncommit: (next, reason) => onvaluecommit?.(next, { reason }),
  });

  const clearable = $derived(clearableProp ?? defaults()?.clearable ?? true);

  // The spinner waits, so results that come at once do not make it flicker.
  let waited = $state(false);
  $effect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      waited = true;
    }, spinnerDelay(input));
    return () => {
      clearTimeout(timer);
      waited = false;
    };
  });
  const spinning = $derived(loading && waited);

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
    filled: entry.filled,
    placeholder,
    // A resting label would lie over that content.
    alwaysFloated: leading !== undefined || trailing !== undefined,
  });
  const field = new FieldState({
    component: "SearchInput",
    uid,
    kind: () => "box",
    labelable: true,
    text: true,
    input: () => fieldInput,
  });
  const editable = $derived(!field.disabled && !field.readonly);

  /** Moves focus to the input. */
  export function focus(): void {
    input?.focus();
  }

  function clear(): void {
    if (!editable) return;
    entry.write("", "clear");
    entry.commit("clear", true);
    input?.focus();
  }
</script>

{#snippet control()}
  <span
    data-ui="search-input.leading"
    data-icon={leading ? undefined : ""}
    data-spinning={spinning ? "" : undefined}
    class={box.part("leading", recipe.part("leading", classes?.leading))}
  >
    <!-- It keeps its place under the spinner, so nothing shifts. -->
    <span>
      {#if leading}{@render leading()}{:else}<Icon icon={icon ?? "search"} />{/if}
    </span>
    {#if spinning}
      <span data-ui="search-input.spinner" class={recipe.part("spinner", classes?.spinner)}>
        <Spinner aria-hidden="true" />
      </span>
    {/if}
  </span>
  <input
    data-ui="search-input.input"
    type="text"
    inputmode="search"
    enterkeyhint="search"
    {...rest}
    bind:this={
      () => input,
      (node) => {
        input = node;
        ref = node;
      }
    }
    {...field.controlProps}
    role="searchbox"
    aria-busy={loading ? "true" : undefined}
    aria-keyshortcuts={editable ? "Escape" : undefined}
    value={entry.text}
    class={box.part("input", recipe.part("input", classes?.input))}
    oninput={(event) => {
      oninput?.(event);
      entry.edited(event.currentTarget);
    }}
    onkeydown={(event) => {
      onkeydown?.(event);
      // Running the same search again is a normal thing to do, so Enter always commits.
      if (commitsWithEnter(event)) entry.commit("enter", true);
      if (event.key === "Escape" && entry.filled && editable && !event.defaultPrevented) {
        // Marked as used: a popup around the field closes on the next press, not on this one.
        event.preventDefault();
        clear();
      }
    }}
  />
  {#if trailing}
    <span
      data-ui="search-input.trailing"
      class={box.part("trailing", recipe.part("trailing", classes?.trailing))}
    >
      {@render trailing()}
    </span>
  {/if}
  {#if clearable && entry.filled && field.tools}
    <!-- Not a tab stop: Escape is its key. -->
    <ControlButton
      name="search-input.clear"
      icon="close"
      tabindex={-1}
      aria-label={config.labels.searchInput.clear}
      class={recipe.part("clear", classes?.clear)}
      onclick={clear}
    />
  {/if}
{/snippet}

<FieldFrame
  name="search-input"
  {field}
  {recipe}
  class={className}
  {classes}
  attributes={{
    "data-icon": leading ? undefined : "",
    "data-loading": loading ? "" : undefined,
  }}
  {control}
/>
