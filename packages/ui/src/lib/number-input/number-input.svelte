<script lang="ts">
  import { flushSync, onMount } from "svelte";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import ControlButton from "../field/control-button.svelte";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import { commitsWithEnter } from "../field/text-entry.svelte.js";
  import { plainNumber } from "../formatting/number.js";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { controlRecipe, fieldRecipe, numberInputRecipe } from "../theme/recipes.js";
  import { Hold } from "./hold.svelte.js";
  import { NumberEntry } from "./number-entry.svelte.js";
  import type { NumberInputProps } from "./types.js";

  let {
    value = $bindable(),
    defaultValue,
    onvaluechange,
    onvaluecommit,
    min,
    max,
    step: stepProp,
    largeStep,
    formatOptions,
    steppers: steppersProp,
    name,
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
  }: NumberInputProps = $props();

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("NumberInput", ["labelPlacement", "size", "steppers"]);
  const recipe = useRecipe(fieldRecipe, numberInputRecipe);
  const box = useRecipe(controlRecipe);
  let input = $state<HTMLInputElement | null>(null);

  const step = $derived(stepProp !== undefined && stepProp > 0 ? stepProp : 1);
  const format = $derived({ locale: config.locale, ...formatOptions });
  const limits = $derived({ min, max, step });
  const negative = $derived(min === undefined || min < 0);

  // svelte-ignore state_referenced_locally (the id it starts with is where the server put it)
  const entry = new NumberEntry({
    uid,
    id,
    value: () => value,
    set: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
    element: () => input,
    format: () => format,
    limits: () => limits,
    // The field is created below, from this entry's text: the type is said for that circle.
    editable: (): boolean => !field.disabled && !field.readonly,
    corrected: (text) => config.labels.numberInput.corrected(text),
    onchange: (next, reason) => onvaluechange?.(next, { reason }),
    oncommit: (next, reason) => onvaluecommit?.(next, { reason }),
  });
  const hold = new Hold({
    step: (direction) => {
      entry.step(direction, step);
    },
    canStep: (direction) => entry.canStep(direction),
    done: () => {
      entry.settle("step");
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
    filled: entry.text !== "",
    placeholder,
    // A resting label would lie over that content.
    alwaysFloated: leading !== undefined || trailing !== undefined,
  });
  const field = new FieldState({
    component: "NumberInput",
    uid,
    kind: () => "box",
    labelable: true,
    text: true,
    input: () => fieldInput,
  });
  const editable = $derived(!field.disabled && !field.readonly);
  const steppers = $derived((steppersProp ?? defaults()?.steppers ?? true) && !field.shownReadonly);

  // The numeric keypads of iOS have no minus key, so a field that takes negative numbers gets
  // the full keyboard there. It is known only once the page runs.
  let ios = $state(false);
  onMount(() => {
    const { userAgent, maxTouchPoints } = navigator;
    ios = /iP(?:hone|ad|od)/u.test(userAgent) || (userAgent.includes("Mac") && maxTouchPoints > 1);
  });
  const keypad = $derived(entry.symbols.fraction ? "decimal" : "numeric");

  const moves: Record<string, readonly [1 | -1, boolean]> = {
    ArrowUp: [1, false],
    ArrowDown: [-1, false],
    PageUp: [1, true],
    PageDown: [-1, true],
  };

  /** Moves focus to the input. */
  export function focus(): void {
    input?.focus();
  }
</script>

{#snippet stepper(part: "increment" | "decrement", direction: 1 | -1)}
  <!-- Not a tab stop: the arrow keys do the same from the input. -->
  <ControlButton
    name="number-input.{part}"
    tabindex={-1}
    aria-label={config.labels.numberInput[part]}
    aria-disabled={entry.hasRoom(direction) ? undefined : "true"}
    disabled={field.disabled}
    class={recipe.part(part, classes?.[part])}
    onpointerdown={(event) => {
      hold.press(event, direction);
    }}
    onpointerup={() => {
      hold.release();
    }}
    onpointerleave={() => {
      hold.release();
    }}
    onpointercancel={() => {
      hold.release();
    }}
    onclick={() => {
      hold.click(direction);
    }}
  >
    <Icon icon={direction > 0 ? "chevronUp" : "chevronDown"} data-fine="" />
    <Icon icon={direction > 0 ? "plus" : "minus"} data-coarse="" />
  </ControlButton>
{/snippet}

{#snippet control()}
  {#if leading || icon}
    <span
      data-ui="number-input.leading"
      data-icon={leading ? undefined : ""}
      class={box.part("leading", recipe.part("leading", classes?.leading))}
    >
      {#if leading}{@render leading()}{:else if icon}<Icon {icon} />{/if}
    </span>
  {/if}
  <input
    data-ui="number-input.input"
    autocomplete="off"
    autocapitalize="none"
    spellcheck={false}
    {...rest}
    bind:this={
      () => input,
      (node) => {
        input = node;
        ref = node;
      }
    }
    {...field.controlProps}
    type="text"
    inputmode={negative && ios ? "text" : keypad}
    role="spinbutton"
    aria-valuenow={entry.value ?? undefined}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuetext={entry.formatted === "" ? undefined : entry.formatted}
    aria-keyshortcuts={editable ? "ArrowUp ArrowDown" : undefined}
    value={entry.text}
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
      if (commitsWithEnter(event)) {
        entry.settle("enter");
        // A form submits as part of this key press, and not every caller of it leaves time for
        // the page to catch up: the hidden input has to hold the committed number now.
        if (name !== undefined) flushSync();
      }
      const move = moves[event.key];
      // With a modifier the keys are the text's: Shift and an arrow selects.
      if (!move || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.defaultPrevented || !editable) return;
      event.preventDefault();
      entry.step(move[0], move[1] ? (largeStep ?? step * 10) : step);
    }}
    onblur={(event) => {
      onblur?.(event);
      entry.settle("blur");
    }}
  />
  {#if trailing}
    <span
      data-ui="number-input.trailing"
      class={box.part("trailing", recipe.part("trailing", classes?.trailing))}
    >
      {@render trailing()}
    </span>
  {/if}
  {#if steppers}
    <div data-ui="number-input.steppers" class={recipe.part("steppers", classes?.steppers)}>
      {@render stepper("increment", 1)}
      {@render stepper("decrement", -1)}
    </div>
  {/if}
{/snippet}

<FieldFrame
  name="number-input"
  {field}
  {recipe}
  class={className}
  {classes}
  attributes={{ "data-icon": icon && !leading ? "" : undefined }}
  {control}
  submit={{ name, value: plainNumber(entry.value), form: rest.form }}
/>
