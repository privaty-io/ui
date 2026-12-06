<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import ControlButton from "../field/control-button.svelte";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import { commitsWithEnter, TextEntry } from "../field/text-entry.svelte.js";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { controlRecipe, fieldRecipe, textInputRecipe } from "../theme/recipes.js";
  import type { TextInputProps, TextInputType } from "./types.js";

  let {
    value = $bindable(),
    defaultValue,
    onvaluechange,
    onvaluecommit,
    type = "text",
    clearable: clearableProp,
    maxlength,
    counter: counterProp,
    icon,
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
    onbeforeinput,
    onkeydown,
    onblur,
    ...rest
  }: TextInputProps = $props();

  // No type the browser validates is rendered: the hints give the same keyboard without it.
  const hints: Record<TextInputType, HTMLInputAttributes> = {
    text: { type: "text" },
    email: { type: "text", inputmode: "email", autocapitalize: "none", spellcheck: false },
    url: { type: "text", inputmode: "url", autocapitalize: "none", spellcheck: false },
    tel: { type: "tel", inputmode: "tel", spellcheck: false },
  };

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("TextInput", ["labelPlacement", "size", "clearable", "counter"]);
  const recipe = useRecipe(fieldRecipe, textInputRecipe);
  const box = useRecipe(controlRecipe);
  // The component's own hold on its element. `ref` is the consumer's: left unbound, it is reset
  // whenever props spread onto the component change.
  let input = $state<HTMLInputElement | null>(null);

  // svelte-ignore state_referenced_locally (the id it starts with is where the server put it)
  const entry = new TextEntry<"clear", "blur" | "enter">({
    uid,
    id,
    value: () => value,
    set: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
    element: () => input,
    maxlength: () => maxlength,
    limitReached: () => config.labels.textInput.limitReached,
    onchange: (next, reason) => onvaluechange?.(next, { reason }),
    oncommit: (next, reason) => onvaluecommit?.(next, { reason }),
  });

  const clearable = $derived(clearableProp ?? defaults()?.clearable ?? false);
  const counter = $derived(counterProp ?? defaults()?.counter ?? false);
  const counterId = $derived(`${id ?? uid}-counter`);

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
    describedBy: counter ? counterId : undefined,
  });
  const field = new FieldState({
    component: "TextInput",
    uid,
    kind: () => "box",
    labelable: true,
    text: true,
    input: () => fieldInput,
  });

  /** Moves focus to the input. */
  export function focus(): void {
    input?.focus();
  }
</script>

{#snippet control()}
  {#if leading || icon}
    <span
      data-ui="text-input.leading"
      data-icon={leading ? undefined : ""}
      class={box.part("leading", recipe.part("leading", classes?.leading))}
    >
      {#if leading}{@render leading()}{:else if icon}<Icon {icon} />{/if}
    </span>
  {/if}
  <input
    data-ui="text-input.input"
    {...hints[type]}
    {...rest}
    bind:this={
      () => input,
      (node) => {
        input = node;
        ref = node;
      }
    }
    {...field.controlProps}
    value={entry.text}
    maxlength={entry.maxlength}
    class={box.part("input", recipe.part("input", classes?.input))}
    oninput={(event) => {
      oninput?.(event);
      entry.edited(event.currentTarget);
    }}
    onbeforeinput={(event) => {
      onbeforeinput?.(event);
      entry.guard(event);
    }}
    onkeydown={(event) => {
      onkeydown?.(event);
      if (commitsWithEnter(event)) entry.commit("enter");
    }}
    onblur={(event) => {
      onblur?.(event);
      entry.commit("blur");
    }}
  />
  {#if trailing}
    <span
      data-ui="text-input.trailing"
      class={box.part("trailing", recipe.part("trailing", classes?.trailing))}
    >
      {@render trailing()}
    </span>
  {/if}
  {#if clearable && entry.filled && field.tools}
    <!-- Not a tab stop: with a keyboard, text is cleared by deleting it. -->
    <ControlButton
      name="text-input.clear"
      icon="close"
      tabindex={-1}
      aria-label={config.labels.textInput.clear}
      class={recipe.part("clear", classes?.clear)}
      onclick={() => {
        if (field.readonly) return;
        entry.write("", "clear");
        input?.focus();
      }}
    />
  {/if}
{/snippet}

{#snippet count()}
  <div
    id={counterId}
    data-ui="text-input.counter"
    data-at-limit={entry.atLimit ? "" : undefined}
    class={recipe.part("counter", classes?.counter)}
  >
    {config.labels.textInput.counter(entry.text.length, maxlength)}
  </div>
{/snippet}

<FieldFrame
  name="text-input"
  {field}
  {recipe}
  class={className}
  {classes}
  attributes={{ "data-icon": icon && !leading ? "" : undefined }}
  {control}
  aside={counter ? count : undefined}
/>
