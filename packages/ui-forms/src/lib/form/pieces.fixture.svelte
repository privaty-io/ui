<script lang="ts">
  import { DateInput, setUiConfig, TextInput } from "@privaty/ui";
  import FormError from "../form-error/form-error.svelte";
  import HiddenInput from "../hidden-input/hidden-input.svelte";
  import ResetButton from "../reset-button/reset-button.svelte";
  import SubmitButton from "../submit-button/submit-button.svelte";
  import Form from "./form.svelte";
  import type { PiecesPage } from "./pieces.fixture.js";
  import Probe from "./probe.fixture.svelte";

  let {
    form,
    host = {},
    submit = {},
    reset = {},
    error = {},
    hidden,
    outside = false,
    shown = true,
    dated = false,
    config = {},
  }: PiecesPage = $props();

  // svelte-ignore state_referenced_locally
  setUiConfig(config);
  let bound = $state<HTMLFormElement | null>();
  // Inside the form the pieces find it themselves. Outside they are handed it, or `null`.
  const given = $derived(outside === true ? form : outside === null ? null : undefined);
</script>

{#snippet pieces()}
  {#if hidden !== undefined}
    <HiddenInput data-test="id" name="id" value={hidden} form={given} />
  {/if}
  {#if error !== false}
    <FormError form={given} {...error} />
  {/if}
  {#if submit !== false}
    <SubmitButton form={given} {...submit} />
  {/if}
  {#if reset !== false}
    <ResetButton form={given} {...reset} />
  {/if}
{/snippet}

<Form {form} bind:ref={bound} validationDebounce={20} {...host}>
  <TextInput label="Name" {...form.field("name")} />
  {#if shown}
    <TextInput label="Email" {...form.field("email")} />
  {/if}
  {#if dated}
    <DateInput label="Born" {...form.field("born")} />
  {/if}
  <Probe where="inside" />
  {#if outside === false}
    {@render pieces()}
  {/if}
</Form>
{#if outside !== false}
  {@render pieces()}
{/if}
<Probe where="outside" />
<output data-test="ref">{bound?.id ?? ""}</output>
