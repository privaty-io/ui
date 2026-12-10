<script lang="ts">
  import { Button, Dialog, Select, TextInput, toast } from "@privaty/ui";
  import { createForm, Form, FormError, SubmitButton } from "@privaty/ui-forms";
  import { Page } from "@privaty/ui-layouts";
  import { createQueryState, FilterBar } from "@privaty/ui-query";
  import { queryParam } from "@privaty/ui-query/sveltekit";
  import { Column, Table } from "@privaty/ui-tables";
  import { orderQuery } from "#lib/orders.js";

  const { data } = $props();

  const roles = [
    { value: "member", label: "Member" },
    { value: "admin", label: "Administrator" },
  ];
  const form = createForm({
    initialValues: { name: "", role: "member" },
    submit: (values) => {
      toast(`Saved ${values.name}`, { tone: "positive" });
    },
  });
  const list = createQueryState({
    definition: orderQuery,
    searchFields: ["customer"],
    url: queryParam("q"),
  });
</script>

<Page title="Orders" description={`${String(data.unpaid)} unpaid`}>
  <FilterBar queryState={list} fieldLabels={{ customer: "Customer", paid: "Paid" }} class="mb-3" />
  <Table rows={data.answer.rows} aria-label="Orders" {...list.table({ total: data.answer.total })}>
    <Column field="customer" label="Customer" rowHeader sortable={list.canSort("customer")} />
    <Column field="status" label="Status" />
    <Column field="total" label="Total" align="end" />
  </Table>

  <Dialog title="A member">
    {#snippet trigger({ props })}
      <Button {...props}>Add a member</Button>
    {/snippet}
    <Form {form}>
      <TextInput label="Name" required {...form.field("name")} />
      <Select label="Role" options={roles} {...form.field("role")} />
      <FormError />
      <SubmitButton>Save</SubmitButton>
    </Form>
  </Dialog>
</Page>
