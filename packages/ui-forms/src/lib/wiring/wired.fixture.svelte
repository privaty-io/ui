<script lang="ts">
  import { Fieldset } from "@privaty/ui";
  import Form from "../form/form.svelte";
  import type { WiredPage } from "./sheet.fixture.js";

  let {
    form,
    wired,
    heard = {},
    connection = {},
    outside = false,
    shown = true,
    locked = false,
  }: WiredPage = $props();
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

<Form {form} validationDebounce={20} {...connection}>
  {#if shown && !outside}
    {@render control()}
  {/if}
  <button type="submit">Save</button>
</Form>
{#if shown && outside}
  {@render control()}
{/if}
