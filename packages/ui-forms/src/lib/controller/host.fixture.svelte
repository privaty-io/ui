<script lang="ts">
  import { TextInput } from "@privaty/ui";
  import { mapProblemDetails } from "../backend/problem-details.js";
  import type { HostPage } from "./host.fixture.js";
  import { coreOf } from "./internals.js";
  import { formAttributes } from "./mounting.js";
  import type { FormConnection } from "./types.js";

  let { form, connection = {}, shown = true, twice = false, second = false }: HostPage = $props();

  const connected = (): FormConnection<unknown> => ({
    settings: { resolveMessage: (issue) => issue.message, mapError: mapProblemDetails },
    validationDebounce: 400,
    resetOnSuccess: true,
    focusOnError: true,
    ...connection,
  });
  // svelte-ignore state_referenced_locally
  const attributes = formAttributes(coreOf(form), connected);
  // svelte-ignore state_referenced_locally
  const again = second ? formAttributes(coreOf(form), connected) : undefined;
</script>

<form {...attributes}>
  <TextInput label="Name" {...form.field("name")} />
  {#if shown}
    <TextInput label="Email" {...form.field("email")} />
  {/if}
  {#if twice}
    <TextInput label="Name again" {...form.field("name")} />
  {/if}
  <button type="submit">Save</button>
  <button type="reset">Clear</button>
</form>
{#if again}
  <form {...again}></form>
{/if}
