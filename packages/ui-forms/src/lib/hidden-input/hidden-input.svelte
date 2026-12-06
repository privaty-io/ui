<script lang="ts" generics="Values">
  import { untrack } from "svelte";
  import { coreOf } from "../controller/internals.js";
  import { formOf } from "../form/context.js";
  import { hold, warnOfIssues, written } from "./hold.js";
  import type { HiddenInputProps } from "./types.js";

  let { name, value, form: formProp, ...rest }: HiddenInputProps<Values> = $props();

  const form = formOf("HiddenInput", () => formProp);
  const core = $derived.by(() => {
    const held = form();
    return held === null ? null : coreOf(held);
  });
  const kind = $derived(typeof value === "number" ? "number" : "string");

  // While the component initializes, which a server does too: the values a form is rendered
  // with hold it. And again whenever the value, the path or the form changes.
  // svelte-ignore state_referenced_locally
  if (core !== null) hold(core, name, value);
  $effect.pre(() => {
    const [held, path, carried] = [core, name, value];
    untrack(() => {
      if (held !== null) hold(held, path, carried);
    });
  });
  $effect(() => {
    if (core !== null) warnOfIssues(core, name);
  });
</script>

{#if core !== null}
  <input
    {...rest}
    type="hidden"
    name={core.backend.fieldName(name, kind)}
    form={core.id}
    value={written(value)}
  />
{/if}
