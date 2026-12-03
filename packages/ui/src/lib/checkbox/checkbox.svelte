<script lang="ts">
  import { useDefaults } from "../config/use-defaults.js";
  import { CheckedEntry } from "../field/checked-entry.svelte.js";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { checkboxRecipe, fieldRecipe } from "../theme/recipes.js";
  import type { CheckboxProps } from "./types.js";

  let {
    checked = $bindable(),
    defaultChecked,
    indeterminate = $bindable(),
    value = "on",
    oncheckedchange,
    onindeterminatechange,
    onvaluecommit,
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
    onchange,
    ...rest
  }: CheckboxProps = $props();

  const uid = $props.id();
  const defaults = useDefaults("Checkbox", ["labelPlacement", "size"]);
  const recipe = useRecipe(fieldRecipe, checkboxRecipe);
  // The component's own hold on its element. `ref` is the consumer's: left unbound, it is reset
  // whenever props spread onto the component change.
  let input = $state<HTMLInputElement | null>(null);

  const mixed = $derived(indeterminate === true);

  // The mixed state is a property of the element and no attribute, so it is not written in the
  // markup, where a server would send it as one. `data-indeterminate` is what styles it.
  $effect(() => {
    if (input) input.indeterminate = mixed;
  });

  // svelte-ignore state_referenced_locally (the id it starts with is where the server put it)
  const entry = new CheckedEntry({
    uid,
    id,
    checked: () => checked,
    set: (next) => {
      checked = next;
    },
    defaultChecked: () => defaultChecked,
    element: () => input,
    blocked: () => field.readonly,
    // What a mixed box turns into does not depend on the state under it, which nobody can see.
    resolve: (to) => (mixed ? true : to),
    onchange: (next) => {
      if (mixed) {
        indeterminate = false;
        onindeterminatechange?.(false, {});
      }
      oncheckedchange?.(next, {});
      onvaluecommit?.(next, {});
      // The browser ended the mixed state on its own. The prop decides here too.
      if (input) input.indeterminate = mixed;
    },
  });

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
    filled: entry.on || mixed,
  });
  const field: FieldState = new FieldState({
    component: "Checkbox",
    uid,
    kind: () => "inline",
    labelable: true,
    input: () => fieldInput,
  });

  /** Moves focus to the checkbox. */
  export function focus(): void {
    input?.focus();
  }
</script>

{#snippet control()}
  <input
    data-ui="checkbox.input"
    {...rest}
    bind:this={
      () => input,
      (node) => {
        input = node;
        ref = node;
      }
    }
    {...field.choiceProps}
    type="checkbox"
    {value}
    checked={entry.on}
    data-indeterminate={mixed ? "" : undefined}
    class={recipe.part("input", classes?.input)}
    onclick={(event) => {
      onclick?.(event);
      entry.guard(event);
    }}
    onchange={(event) => {
      onchange?.(event);
      entry.toggled(event.currentTarget);
    }}
  />
  <span data-ui="checkbox.box" aria-hidden="true" class={recipe.part("box", classes?.box)}>
    <Icon
      icon={mixed ? "minus" : "check"}
      data-ui="checkbox.indicator"
      class={recipe.part("indicator", classes?.indicator)}
    />
  </span>
{/snippet}

<FieldFrame name="checkbox" {field} {recipe} class={className} {classes} {control} />
