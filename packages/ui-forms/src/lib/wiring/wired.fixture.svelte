<script lang="ts">
  import { Fieldset } from "@privaty/ui";
  import { coreOf } from "../controller/internals.js";
  import { formAttributes } from "../controller/mounting.js";
  import { connecting, type WiredPage } from "./sheet.fixture.js";

  let {
    form,
    wired,
    heard = {},
    connection = {},
    outside = false,
    shown = true,
    locked = false,
  }: WiredPage = $props();

  // svelte-ignore state_referenced_locally
  const attributes = formAttributes(
    coreOf(form),
    connecting(() => connection),
  );
</script>

{#snippet control()}
  <div data-test="control">
    {#if locked}
      <Fieldset label="Locked" readonly>
        <wired.component label="Field" {...wired.given} {...wired.wire(form, heard)} />
      </Fieldset>
    {:else}
      <wired.component label="Field" {...wired.given} {...wired.wire(form, heard)} />
    {/if}
  </div>
{/snippet}

<form {...attributes}>
  {#if shown && !outside}
    {@render control()}
  {/if}
  <button type="submit">Save</button>
</form>
{#if shown && outside}
  {@render control()}
{/if}
