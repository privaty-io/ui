<script lang="ts">
  import {
    Checkbox,
    CheckboxGroup,
    DateRangePicker,
    NumberInput,
    TagsInput,
    TextInput,
  } from "@privaty/ui";
  import FormError from "../form-error/form-error.svelte";
  import Form from "../form/form.svelte";
  import HiddenInput from "../hidden-input/hidden-input.svelte";
  import ResetButton from "../reset-button/reset-button.svelte";
  import SubmitButton from "../submit-button/submit-button.svelte";
  import type { BookingPage } from "./fake.fixture.js";

  let { form }: BookingPage = $props();

  const rooms = [
    { value: 1, label: "One" },
    { value: 2, label: "Two" },
  ];
</script>

<Form {form} validationDebounce={20}>
  <HiddenInput {form} name="id" value={7} />
  <TextInput label="Name" {...form.field("name")} />
  <NumberInput label="Seats" {...form.number("seats")} />
  <Checkbox label="Agreed" {...form.checked("agreed")} />
  <TagsInput label="Tags" {...form.list("tags")} />
  <CheckboxGroup label="Rooms" options={rooms} {...form.list("rooms", { of: "number" })} />
  <DateRangePicker label="Stay" {...form.range("from", "to")} />
  <TextInput label="Guest" {...form.field("guests.0.name")} />
  <FormError />
  <SubmitButton enabledWhen="always" />
  <ResetButton />
</Form>
