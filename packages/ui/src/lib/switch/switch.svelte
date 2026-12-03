<script lang="ts">
  import { untrack } from "svelte";
  import { announce } from "../announcer/announcer.js";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import { CheckedEntry } from "../field/checked-entry.svelte.js";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import { spinnerDelay } from "../internal/spinner-delay.js";
  import { isThenable } from "../internal/thenable.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import Spinner from "../spinner/spinner.svelte";
  import { fieldRecipe, switchRecipe } from "../theme/recipes.js";
  import type { SwitchProps } from "./types.js";

  let {
    checked = $bindable(),
    defaultChecked,
    value = "on",
    loading,
    oncheckedchange,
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
  }: SwitchProps = $props();

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("Switch", ["labelPlacement", "size"]);
  const recipe = useRecipe(fieldRecipe, switchRecipe);
  let input = $state<HTMLInputElement | null>(null);

  // Saves that a handler returned a promise for and that have not settled.
  let pending = $state(0);
  // Whether one of them has taken longer than the spinner waits.
  let waited = $state(false);
  const busy = $derived(loading === true || pending > 0);
  const spinning = $derived(loading === true || (pending > 0 && waited));

  $effect(() => {
    const timer =
      pending > 0
        ? setTimeout(
            () => {
              waited = true;
            },
            spinnerDelay(untrack(() => input)),
          )
        : undefined;
    return () => {
      clearTimeout(timer);
      waited = false;
    };
  });

  // A save that failed puts the switch back. That happens later, when focus may be elsewhere,
  // so it is said: the state changing on the element alone would go unheard.
  function revert(to: boolean): void {
    entry.restore(to);
    const name = field.name();
    const said = to ? config.labels.switch.revertedOn : config.labels.switch.revertedOff;
    announce(name ? `${name}: ${said}` : said);
  }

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
    blocked: () => field.readonly || busy,
    onchange: (next, from) => {
      const saving = oncheckedchange?.(next, {});
      onvaluecommit?.(next, {});
      if (!isThenable(saving)) return;
      pending += 1;
      void Promise.resolve(saving).then(
        () => {
          pending -= 1;
        },
        (reason: unknown) => {
          pending -= 1;
          revert(from);
          // Passed on, so it still reaches the page as an unhandled rejection.
          throw reason;
        },
      );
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
    filled: entry.on,
  });
  const field: FieldState = new FieldState({
    component: "Switch",
    uid,
    kind: () => "inline",
    labelable: true,
    input: () => fieldInput,
  });

  /** Moves focus to the switch. */
  export function focus(): void {
    input?.focus();
  }
</script>

{#snippet control()}
  <!-- Busy is said with ARIA and not with `disabled`: the switch keeps focus while it saves. -->
  <input
    data-ui="switch.input"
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
    role="switch"
    {value}
    checked={entry.on}
    aria-busy={busy ? "true" : undefined}
    aria-disabled={busy ? "true" : undefined}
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
  <span data-ui="switch.track" aria-hidden="true" class={recipe.part("track", classes?.track)}>
    <span data-ui="switch.thumb" class={recipe.part("thumb", classes?.thumb)}>
      {#if spinning}
        <span data-ui="switch.spinner" class={recipe.part("spinner", classes?.spinner)}>
          <Spinner aria-hidden="true" />
        </span>
      {/if}
    </span>
  </span>
{/snippet}

<FieldFrame
  name="switch"
  {field}
  {recipe}
  class={className}
  {classes}
  attributes={{ "data-loading": busy ? "" : undefined }}
  {control}
/>
