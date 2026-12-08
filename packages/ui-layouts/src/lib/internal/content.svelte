<!-- A content prop that is usually plain text and may be a snippet: `title`, `description`. -->
<script lang="ts">
  import type { Snippet } from "svelte";

  const { value }: { value: string | Snippet | undefined } = $props();
</script>

{#if typeof value === "string"}{value}{:else if value}{@render value()}{/if}
