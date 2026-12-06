<script lang="ts">
  import { Button, getUiConfig } from "@privaty/ui";
  import { useDefaults } from "@privaty/ui/recipes";
  import { coreOf } from "../controller/internals.js";
  import { formOf } from "../form/context.js";
  import type { SubmitButtonProps } from "./types.js";

  let {
    enabledWhen: enabledWhenProp,
    form: formProp,
    variant,
    size,
    disabled,
    loading,
    children,
    ref = $bindable(),
    ...rest
  }: SubmitButtonProps = $props();

  const config = getUiConfig();
  const defaults = useDefaults("SubmitButton", ["enabledWhen", "variant", "size"]);
  const form = formOf("SubmitButton", () => formProp);

  const enabledWhen = $derived(enabledWhenProp ?? defaults()?.enabledWhen ?? "dirty-and-valid");
  const open = $derived.by(() => {
    const held = form();
    if (held === null || disabled === true || !held.ready) return false;
    if (enabledWhen === "always") return true;
    return held.valid && (enabledWhen === "valid" || held.dirty);
  });

  const gate = (): boolean => open;

  // The gate is the controller's to keep: a press, `Enter` in a field and `form.submit()` all
  // ask it, so it holds where a disabled button is only marked as one.
  $effect((): (() => void) | undefined => {
    const held = form();
    if (held === null) return undefined;
    const { gates } = coreOf(held);
    gates.add(gate);
    return () => {
      gates.delete(gate);
    };
  });
</script>

<Button
  data-ui="submit-button"
  {...rest}
  bind:ref
  type="submit"
  form={form()?.id}
  variant={variant ?? defaults()?.variant ?? "primary"}
  size={size ?? defaults()?.size}
  disabled={!open}
  loading={loading === true || form()?.submitting === true}
>
  {#if children}
    {@render children()}
  {:else}
    {config.labels.submitButton?.label ?? "Submit"}
  {/if}
</Button>
