<!-- A form of two fields, rendered by `Form`: what the controller's tests look at. -->
<script lang="ts">
  import { TextInput } from "@privaty/ui";
  import Form from "../form/form.svelte";
  import type { HostPage } from "./host.fixture.js";

  let { form, connection = {}, shown = true, twice = false, second = false }: HostPage = $props();
</script>

<Form {form} {...connection}>
  <TextInput label="Name" {...form.field("name")} />
  {#if shown}
    <TextInput label="Email" {...form.field("email")} />
  {/if}
  {#if twice}
    <TextInput label="Name again" {...form.field("name")} />
  {/if}
  <button type="submit">Save</button>
  <button type="reset">Clear</button>
</Form>
{#if second}
  <Form {form}><span>Second</span></Form>
{/if}
