<!-- Fields that are required or not, inside a form, in a group of the form's and beside it. -->
<script lang="ts">
  import { Fieldset, TextInput } from "@privaty/ui";
  import Form from "./form.svelte";
  import type { MarkersPage } from "./pieces.fixture.js";

  let { form, marker, required }: MarkersPage = $props();
</script>

<Form {form} {marker}>
  {#each required as needed, at (at)}
    <TextInput label="Field" data-test="field{at}" required={needed} />
  {/each}
  <Fieldset label="Own" marker="required">
    <TextInput label="Grouped" data-test="grouped" required />
  </Fieldset>
</Form>
<TextInput label="Beside" data-test="beside" />
