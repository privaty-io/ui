<script lang="ts">
  import { getUiConfig } from "./context.svelte.js";

  const { name = "reader" }: { name?: string } = $props();

  const config = getUiConfig();
</script>

<p data-test={name}>
  {config.labels.sheet.close}|{config.labels.themeToggle.label}|{config.locale ??
    "no locale"}|{config.field.marker}
</p>
