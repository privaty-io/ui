<script lang="ts">
  import { Button, getUiConfig } from "@privaty/ui";
  import { useDefaults } from "@privaty/ui/recipes";
  import { formOf } from "../form/context.js";
  import type { ResetButtonProps } from "./types.js";

  let {
    form: formProp,
    variant,
    size,
    disabled,
    children,
    ref = $bindable(),
    ...rest
  }: ResetButtonProps = $props();

  const config = getUiConfig();
  const defaults = useDefaults("ResetButton", ["variant", "size"]);
  const form = formOf("ResetButton", () => formProp);

  // There is something to undo, and nothing is on its way.
  const idle = $derived.by(() => {
    const held = form();
    return held === null || !held.dirty || held.submitting;
  });
</script>

<Button
  data-ui="reset-button"
  {...rest}
  bind:ref
  type="reset"
  form={form()?.id}
  variant={variant ?? defaults()?.variant}
  size={size ?? defaults()?.size}
  disabled={disabled === true || idle}
>
  {#if children}
    {@render children()}
  {:else}
    {config.labels.resetButton?.label ?? "Reset"}
  {/if}
</Button>
