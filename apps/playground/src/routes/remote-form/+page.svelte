<!-- What `apps/checks` goes through with the real framework: `pnpm --filter checks forms`. -->
<script lang="ts">
  import {
    Checkbox,
    DateInput,
    MultiSelect,
    NumberInput,
    Select,
    TextInput,
    Tile,
  } from "@privaty/ui";
  import { Form, FormError, HiddenInput, ResetButton, SubmitButton } from "@privaty/ui-forms";
  import { remoteForm } from "@privaty/ui-forms/sveltekit";
  import { page } from "$app/state";
  import FormState from "#lib/FormState.svelte";
  import { saveOrder, savedCount, saveRow } from "./order.remote.js";
  import { articles, blank, browserRules, plans } from "./order.js";

  // `?schema=0`: no rules in the browser, so the server is asked about every edit.
  const ruled = page.url.searchParams.get("schema") !== "0";
  const form = remoteForm(saveOrder, {
    schema: ruled ? browserRules : undefined,
    initialValues: blank,
  });
  const count = savedCount();
  let said = $state("Nothing sent yet");

  const rows = [1, "row 7/a"].map((key) => ({ key, form: remoteForm(saveRow.for(key)) }));
  let heard = $state<string[]>(rows.map(() => "Nothing sent yet"));
</script>

<h1 class="sr-only">Remote form</h1>

<Tile
  title="A remote form with a control of every kind"
  description="The server answers with what it received. It refuses taken@example.com, the article “none” and the name “closed”, finds a name of one letter too short, and sends “elsewhere” somewhere else."
>
  <Form
    {form}
    class="max-w-xl"
    data-test="order"
    onsuccess={(result) => {
      said = JSON.stringify(result?.received ?? null);
    }}
    onfailure={(error) => {
      said = `Failed: ${error instanceof Error ? error.message : String(error)}`;
    }}
  >
    <HiddenInput name="team" value={7} />
    <TextInput label="Name" required {...form.field("name")} />
    <TextInput label="Email" required {...form.field("email")} />
    <NumberInput label="Seats" {...form.number("seats")} />
    <Select label="Plan" options={plans} {...form.field("plan")} />
    <DateInput label="From" {...form.field("from")} />
    <MultiSelect label="Articles" options={articles} {...form.list("ids", { of: "number" })} />
    <TextInput label="Sku" {...form.field("lines.0.sku")} />
    <Checkbox label="News" {...form.checked("news")} />
    <FormError />
    <div class="flex flex-wrap gap-2">
      <SubmitButton enabledWhen="always">Save</SubmitButton>
      <ResetButton />
    </div>
  </Form>
  <FormState {form} name="order" {said} />
  <p class="mt-2 text-ui-sm text-ui-muted">
    Saved by this server: <span data-test="saved-count">{count.current ?? "…"}</span>
    {#if page.url.searchParams.get("came") === "back"}
      <span data-test="came-back">, and the server sent the page here</span>
    {/if}
  </p>
</Tile>

<Tile
  title="Two rows on one remote function"
  description="Each is a keyed instance, with an id, issues and a submission of its own. The server refuses the label “bad”."
>
  <div class="grid gap-6 sm:grid-cols-2">
    {#each rows as row, at (row.key)}
      <div>
        <Form
          form={row.form}
          data-test="row-{at}"
          onsuccess={(label) => {
            heard[at] = `Saved ${label ?? ""}`;
          }}
        >
          <TextInput label="Label of row {row.key}" {...row.form.field("label")} />
          <FormError />
          <SubmitButton enabledWhen="always">Save row</SubmitButton>
        </Form>
        <p class="mt-2 text-ui-sm text-ui-muted" data-test="row-{at}-said">{heard[at]}</p>
      </div>
    {/each}
  </div>
</Tile>
