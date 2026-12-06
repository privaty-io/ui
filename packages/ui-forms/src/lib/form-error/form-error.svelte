<script lang="ts">
  import { Alert, announce, getUiConfig } from "@privaty/ui";
  import { useDefaults, useRecipe } from "@privaty/ui/recipes";
  import { formOf } from "../form/context.js";
  import { formErrorRecipe } from "../theme/recipes.js";
  import type { FormErrorProps } from "./types.js";

  let {
    form: formProp,
    variant,
    politeness,
    children,
    classes,
    ref = $bindable(),
    ...rest
  }: FormErrorProps = $props();

  const config = getUiConfig();
  const defaults = useDefaults("FormError", ["variant"]);
  const recipe = useRecipe(formErrorRecipe);
  const form = formOf("FormError", () => formProp);

  // The general message for a submission that failed, never what it threw: that may be anything.
  const messages = $derived.by((): readonly string[] => {
    const held = form();
    if (held === null) return [];
    const general = config.labels.formError?.general ?? "Something went wrong. Please try again.";
    return [...(held.submitError === undefined ? [] : [general]), ...held.formErrors];
  });

  // The alert says itself when it appears. What changes while it stands there is said here.
  let said: string | undefined;
  $effect(() => {
    const text = messages.join(" ");
    if (said !== undefined && text !== "" && text !== said && politeness !== "off") {
      announce(text, { politeness: politeness ?? "assertive" });
    }
    said = text === "" ? undefined : text;
  });
</script>

{#if messages.length > 0}
  <Alert
    data-ui="form-error"
    {...rest}
    bind:ref
    tone="critical"
    variant={variant ?? defaults()?.variant}
    {politeness}
    {classes}
  >
    {#if children}
      {@render children({ messages, error: form()?.submitError })}
    {:else if messages.length === 1}
      <div data-ui="form-error.message" class={recipe.part("message", classes?.message)}>
        {messages.at(0)}
      </div>
    {:else}
      <ul data-ui="form-error.list" class={recipe.part("list", classes?.list)}>
        {#each messages as message, at (at)}
          <!-- The space is for what reads the list as one text, as the alert does to announce it:
               the sentences stay apart. -->
          <li data-ui="form-error.message" class={recipe.part("message", classes?.message)}>
            {`${message} `}
          </li>
        {/each}
      </ul>
    {/if}
  </Alert>
{/if}
