<!-- A field wired by hand, as the wiring's spec writes one: the props are taken apart, around a
     native input in core's `Field`. -->
<script lang="ts">
  import { Field } from "@privaty/ui";
  import { attachmentOf } from "../controller/attachment.js";
  import { coreOf } from "../controller/internals.js";
  import { formAttributes } from "../controller/mounting.js";
  import { connecting, type ByHandPage } from "./sheet.fixture.js";

  let { form, attached = false }: ByHandPage = $props();

  // svelte-ignore state_referenced_locally
  const attributes = formAttributes(
    coreOf(form),
    connecting(() => ({})),
  );
  const text = $derived(form.field("text"));
</script>

<form {...attributes}>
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
</form>
