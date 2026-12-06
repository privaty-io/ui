<!-- The same form on a remote function of SvelteKit's. The fields, the buttons and the error are
     written as on the form beside it: only the controller is made another way. -->
<script lang="ts">
  import { toast } from "@privaty/ui";
  import { Form, FormError, HiddenInput, ResetButton, SubmitButton } from "@privaty/ui-forms";
  import { remoteForm } from "@privaty/ui-forms/sveltekit";
  import FormState from "#lib/FormState.svelte";
  import MemberFields from "./MemberFields.svelte";
  import { saveMember } from "./member.remote.js";
  import { memberSchema, nobody } from "./member.js";

  let said = $state("Nothing sent yet");

  const form = remoteForm(saveMember, { schema: memberSchema, initialValues: nobody });
</script>

<Form
  {form}
  class="max-w-xl"
  data-test="remote"
  onsuccess={(saved) => {
    said = `Saved ${JSON.stringify(saved ?? null)}`;
    toast("Member saved", { tone: "positive" });
  }}
  onfailure={(error) => {
    said = `Failed: ${error instanceof Error ? error.message : String(error)}`;
  }}
>
  <HiddenInput name="team" value={7} />
  <MemberFields {form} />
  <FormError />
  <div class="flex flex-wrap gap-2">
    <SubmitButton>Save member</SubmitButton>
    <ResetButton />
  </div>
</Form>
<FormState {form} name="remote" {said} />
