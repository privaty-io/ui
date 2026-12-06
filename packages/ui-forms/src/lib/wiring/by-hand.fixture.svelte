<!-- A field wired by hand, as the wiring's spec writes one: the props are taken apart, around a
     native input in core's `Field`. -->
<script lang="ts">
  import { Field } from "@privaty/ui";
  import { attachmentOf } from "../controller/attachment.js";
  import Form from "../form/form.svelte";
  import type { ByHandPage } from "./sheet.fixture.js";

  let { form, attached = false }: ByHandPage = $props();

  const text = $derived(form.field("text"));
</script>

<Form {form} validationDebounce={20}>
  <Field label="Field" error={text.error}>
    {#snippet children({ props })}
      <input
        {...props}
        data-test="code"
        type="text"
        name={text.name}
        form={text.form}
        value={text.value ?? ""}
        oninput={(event) => {
          text.onvaluechange(event.currentTarget.value);
        }}
        onchange={(event) => {
          text.onvaluecommit(event.currentTarget.value);
        }}
        {@attach attached ? attachmentOf(text) : undefined}
      />
    {/snippet}
  </Field>
  <button type="submit">Save</button>
</Form>
