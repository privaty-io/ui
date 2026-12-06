<!-- The fields of a member, for a form of either kind: the wiring is the controller's, and the
     same on both. -->
<script lang="ts">
  import { Checkbox, DatePicker, NumberInput, Select, TextInput } from "@privaty/ui";
  import type { FormController } from "@privaty/ui-forms";
  import { roles, type Member } from "./member.js";

  const { form }: { form: FormController<Member> } = $props();
</script>

<TextInput label="Name" required {...form.field("name")} />
<TextInput
  label="Email"
  type="email"
  required
  description="The server refuses taken@example.com."
  {...form.field("email")}
/>
<div class="grid gap-x-4 gap-y-[calc(var(--ui-field-gap)*3)] sm:grid-cols-2">
  <Select label="Role" options={roles} clearable={false} {...form.field("role")} />
  <NumberInput label="Seats" min={1} {...form.number("seats")} />
</div>
<DatePicker label="Starts" {...form.field("from")} />
<Checkbox label="Send the newsletter" {...form.checked("news")} />
