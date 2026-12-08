<script lang="ts">
  import { TextInput } from "@privaty/ui";
  import { Page } from "@privaty/ui-layouts";
</script>

<Page title="Suppliers" description="Another page of the section, in the same sidebar">
  <p class="mb-3 max-w-prose text-ui-muted">
    A page with a field, for a look at the sidebar beside something that is typed into.
  </p>
  <div class="max-w-sm">
    <TextInput label="Find a supplier" placeholder="A dairy, a village" />
  </div>
</Page>
