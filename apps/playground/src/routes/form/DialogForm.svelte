<!-- A form in the body of a dialog, with its buttons in the footer: they stand outside the
     form's element and are handed the controller. -->
<script lang="ts">
  import { Button, Dialog, TextInput, toast } from "@privaty/ui";
  import { createForm, Form, FormError, ResetButton, SubmitButton } from "@privaty/ui-forms";
  import { wait } from "./member.js";

  let open = $state(false);
  let said = $state("Nothing sent yet");

  const form = createForm({
    initialValues: { name: "", city: "" },
    submit: async (supplier) => {
      await wait(700);
      if (supplier.name.trim().toLowerCase() === "offline") throw new Error("Failed to fetch");
      return supplier.name;
    },
  });
</script>

<div class="flex flex-wrap items-center gap-3">
  <Dialog title="New supplier" description="Name it, and say where it is." bind:open>
    {#snippet trigger({ props })}
      <Button {...props}>New supplier</Button>
    {/snippet}
    <Form
      {form}
      data-test="dialog"
      onsuccess={(name) => {
        said = `Saved ${name}`;
        open = false;
        toast("Supplier saved", { tone: "positive" });
      }}
    >
      <TextInput label="Name" required {...form.field("name")} />
      <TextInput label="City" {...form.field("city")} />
      <FormError />
    </Form>
    {#snippet footer({ close })}
      <Button onclick={close}>Cancel</Button>
      <ResetButton {form} />
      <SubmitButton {form} />
    {/snippet}
  </Dialog>
  <p class="text-ui-sm text-ui-muted" data-test="dialog-said">{said}</p>
</div>
