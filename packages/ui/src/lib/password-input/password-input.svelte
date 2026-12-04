<script lang="ts">
  import { DEV } from "esm-env";
  import { tick } from "svelte";
  import { on } from "svelte/events";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import ControlButton from "../field/control-button.svelte";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import { commitsWithEnter, TextEntry } from "../field/text-entry.svelte.js";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { controlRecipe, fieldRecipe, passwordInputRecipe } from "../theme/recipes.js";
  import type { PasswordInputProps } from "./types.js";

  let {
    value = $bindable(),
    defaultValue,
    onvaluechange,
    onvaluecommit,
    revealed: revealedProp = $bindable(),
    revealable: revealableProp,
    onrevealedchange,
    autocomplete,
    maxlength,
    icon,
    leading,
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
  }: PasswordInputProps = $props();
  const revealed = $derived(revealedProp ?? false);

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("PasswordInput", ["labelPlacement", "size", "revealable"]);
  const recipe = useRecipe(fieldRecipe, passwordInputRecipe);
  const box = useRecipe(controlRecipe);
  let input = $state<HTMLInputElement | null>(null);

  const revealable = $derived(revealableProp ?? defaults()?.revealable ?? true);
  const shown = $derived(revealable && revealed);

  // svelte-ignore state_referenced_locally (the id it starts with is where the server put it)
  const entry = new TextEntry<never, "blur" | "enter">({
    uid,
    id,
    value: () => value,
    set: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
    element: () => input,
    maxlength: () => maxlength,
    onchange: (next, reason) => onvaluechange?.(next, { reason }),
    oncommit: (next, reason) => onvaluecommit?.(next, { reason }),
    onreset: () => {
      revealedProp = false;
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
    filled: entry.filled,
    placeholder,
    // A resting label would lie over that content.
    alwaysFloated: leading !== undefined,
  });
  const field = new FieldState({
    component: "PasswordInput",
    uid,
    kind: () => "box",
    labelable: true,
    text: true,
    input: () => fieldInput,
  });

  // A password that is shown is masked again when its form is submitted: it is not left on
  // screen, and a password manager is handed a password field. The element is masked here and
  // now, since the browser reads it before the state has reached the page.
  $effect(() =>
    on(
      document,
      "submit",
      (event) => {
        if (!input || input.form !== event.target || !revealed) return;
        input.type = "password";
        revealedProp = false;
      },
      { capture: true },
    ),
  );

  if (DEV) {
    $effect(() => {
      if (autocomplete === undefined) {
        console.warn(
          "[@privaty/ui] PasswordInput: no autocomplete. Say what the field is: " +
            '"current-password", "new-password", "one-time-code" or "off".',
        );
      }
    });
  }

  /** Moves focus to the input. */
  export function focus(): void {
    input?.focus();
  }

  // Changing the type of an input can move its caret, so the selection is put back.
  async function toggle(): Promise<void> {
    const selection = input && {
      start: input.selectionStart,
      end: input.selectionEnd,
      direction: input.selectionDirection ?? undefined,
    };
    revealedProp = !revealed;
    onrevealedchange?.(revealed, {});
    await tick();
    if (input && selection) {
      input.setSelectionRange(selection.start, selection.end, selection.direction);
    }
  }
</script>

{#snippet control()}
  {#if leading || icon}
    <span
      data-ui="password-input.leading"
      data-icon={leading ? undefined : ""}
      class={box.part("leading", recipe.part("leading", classes?.leading))}
    >
      {#if leading}{@render leading()}{:else if icon}<Icon {icon} />{/if}
    </span>
  {/if}
  <input
    data-ui="password-input.input"
    autocapitalize="none"
    autocorrect="off"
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
    type={shown ? "text" : "password"}
    {autocomplete}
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
  {#if revealable}
    <!-- A tab stop: nothing on the input itself shows the password. The icon is what a press
         will do. -->
    <ControlButton
      name="password-input.reveal"
      icon={shown ? "eyeOff" : "eye"}
      aria-label={config.labels.passwordInput.reveal}
      aria-pressed={shown}
      aria-controls={field.id}
      disabled={field.disabled}
      class={recipe.part("reveal", classes?.reveal)}
      onclick={toggle}
    />
  {/if}
{/snippet}

<FieldFrame
  name="password-input"
  {field}
  {recipe}
  class={className}
  {classes}
  attributes={{ "data-icon": icon && !leading ? "" : undefined }}
  {control}
/>
