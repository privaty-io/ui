<!-- A form made with `createForm`: its `submit` is whatever calls the API. Here it is a function
     that waits and answers as an API would, with problem details where it refuses. -->
<script lang="ts">
  import { SegmentedControl, toast } from "@privaty/ui";
  import {
    createForm,
    Form,
    FormError,
    type FormMarker,
    HiddenInput,
    ResetButton,
    SubmitButton,
    type SubmitButtonEnabledWhen,
  } from "@privaty/ui-forms";
  import FormState from "#lib/FormState.svelte";
  import MemberFields from "./MemberFields.svelte";
  import { memberSchema, nobody, wait, type Member } from "./member.js";

  const gates: SubmitButtonEnabledWhen[] = ["dirty-and-valid", "valid", "always"];
  const policies: FormMarker[] = ["required", "optional", "auto", "none"];

  let enabledWhen = $state<SubmitButtonEnabledWhen>("dirty-and-valid");
  let marker = $state<FormMarker>("required");
  let said = $state("Nothing sent yet");

  function refused(errors: { message: string; location?: string }[]): Error {
    const body = { status: 422, title: "Unprocessable Entity", errors };
    return Object.assign(new Error("422"), { body });
  }

  // It answers with some of what it was sent, so the page can show the kinds that arrived.
  async function save(member: Member): Promise<{ id: number; team: number; seats?: number }> {
    await wait(900);
    if (member.email === "taken@example.com") {
      throw refused([{ message: "This address is already a member.", location: "body.email" }]);
    }
    if (member.name.trim().toLowerCase() === "closed") {
      throw refused([{ message: "The list is closed." }]);
    }
    if (member.name.trim().toLowerCase() === "offline") throw new Error("Failed to fetch");
    return { id: 42, team: member.team, seats: member.seats };
  }

  const form = createForm({ initialValues: nobody, schema: memberSchema, submit: save });
</script>

<div class="mb-4 flex flex-wrap gap-4">
  <SegmentedControl
    label="The submit button is on"
    options={gates}
    size="sm"
    bind:value={enabledWhen}
  />
  <SegmentedControl label="Markers" options={policies} size="sm" bind:value={marker} />
</div>

<Form
  {form}
  {marker}
  class="max-w-xl"
  data-test="api"
  onsuccess={(saved) => {
    said = `Saved ${JSON.stringify(saved)}`;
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
    <SubmitButton {enabledWhen}>Save member</SubmitButton>
    <ResetButton />
  </div>
</Form>
<FormState {form} name="api" {said} />
