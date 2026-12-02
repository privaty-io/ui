<!-- A region with config of its own: what `setUiConfig` in a layout does for its subtree. -->
<script lang="ts">
  import { type PartialUiConfig, setUiConfig } from "@privaty/ui";
  import type { Snippet } from "svelte";

  const { config, children }: { config: PartialUiConfig; children: Snippet } = $props();

  // svelte-ignore state_referenced_locally
  setUiConfig(config);
</script>

{@render children()}
