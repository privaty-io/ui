<script lang="ts">
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import { TextEntry } from "../field/text-entry.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { controlRecipe, fieldRecipe, textareaRecipe } from "../theme/recipes.js";
  import { autosize } from "./autosize.svelte.js";
  import type { TextareaProps } from "./types.js";

  let {
    value = $bindable(),
    defaultValue,
    onvaluechange,
    onvaluecommit,
    rows: rowsProp,
    maxRows: maxRowsProp,
    maxlength,
    counter: counterProp,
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
    onblur,
    ...rest
  }: TextareaProps = $props();

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("Textarea", [
    "labelPlacement",
    "size",
    "rows",
    "maxRows",
    "counter",
  ]);
  const recipe = useRecipe(fieldRecipe, textareaRecipe);
  const box = useRecipe(controlRecipe);
  let input = $state<HTMLTextAreaElement | null>(null);

  // svelte-ignore state_referenced_locally (the id it starts with is where the server put it)
  const entry = new TextEntry<never, "blur">({
    uid,
    id,
    value: () => value,
    set: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
    element: () => input,
    maxlength: () => maxlength,
    limitReached: () => config.labels.textarea.limitReached,
    onchange: (next, reason) => onvaluechange?.(next, { reason }),
    oncommit: (next, reason) => onvaluecommit?.(next, { reason }),
  });

  const rows = $derived(Math.max(1, rowsProp ?? defaults()?.rows ?? 3));
  const maxRows = $derived(Math.max(rows, maxRowsProp ?? defaults()?.maxRows ?? 10));
  const counter = $derived(counterProp ?? defaults()?.counter ?? false);
  const counterId = $derived(`${id ?? uid}-counter`);
  // Where neither CSS nor script has sized it yet (a server's markup, in a browser that cannot
  // size it in CSS), the lines the text is written in are the closest guess there is.
  const lines = $derived(Math.min(maxRows, Math.max(rows, entry.text.split("\n").length)));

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
    // A box of several lines has no one line for a label to rest on.
    alwaysFloated: true,
    describedBy: counter ? counterId : undefined,
  });
  const field = new FieldState({
    component: "Textarea",
    uid,
    kind: () => "box",
    labelable: true,
    text: true,
    input: () => fieldInput,
  });

  autosize(
    () => input,
    () => entry.text,
  );

  /** Moves focus to the textarea. */
  export function focus(): void {
    input?.focus();
  }
</script>

{#snippet control()}
  <textarea
    data-ui="textarea.input"
    {...rest}
    bind:this={
      () => input,
      (node) => {
        input = node;
        ref = node;
      }
    }
    {...field.controlProps}
    rows={lines}
    style:--textarea-rows={rows}
    style:--textarea-max-rows={maxRows}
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
    onblur={(event) => {
      onblur?.(event);
      entry.commit("blur");
    }}></textarea>
{/snippet}

{#snippet count()}
  <div
    id={counterId}
    data-ui="textarea.counter"
    data-at-limit={entry.atLimit ? "" : undefined}
    class={recipe.part("counter", classes?.counter)}
  >
    {config.labels.textarea.counter(entry.text.length, maxlength)}
  </div>
{/snippet}

<FieldFrame
  name="textarea"
  {field}
  {recipe}
  class={className}
  {classes}
  {control}
  aside={counter ? count : undefined}
/>
