<!-- Internal. The question a table asks before a row is deleted. -->
<script lang="ts" generics="Row">
  import { ConfirmDialog } from "@privaty/ui";
  import type { TableRemoval } from "./removal.svelte.js";

  interface Props {
    removal: TableRemoval<Row>;
    /** The question was answered, either way. */
    onclose: () => void;
  }

  const { removal, onclose }: Props = $props();
</script>

<ConfirmDialog
  bind:open={() => removal.open, (open) => (removal.open = open ?? false)}
  tone="critical"
  title={removal.question.title}
  description={removal.question.description}
  confirmLabel={removal.question.confirmLabel}
  confirmPhrase={removal.question.confirmPhrase}
  onconfirm={() => removal.confirm()}
  onopenchange={(open) => {
    if (!open) onclose();
  }}
/>
