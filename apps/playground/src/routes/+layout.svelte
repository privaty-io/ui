<script lang="ts">
  import { type Density, theme, ThemeProvider } from "@privaty/ui";
  import type { Snippet } from "svelte";
  import "../app.css";

  const { children }: { children: Snippet } = $props();

  let density = $state<Density>("comfortable");
</script>

<ThemeProvider />

<div class="flex min-h-dvh flex-col gap-ui-gutter p-ui-gutter" data-ui-density={density}>
  <header
    class="flex flex-wrap items-center gap-4 rounded-ui-surface border-ui border-ui-line bg-ui-surface px-3 py-2"
  >
    <a href="/" class="font-ui-strong">Privaty UI</a>
    <nav class="flex gap-3 text-ui-sm text-ui-muted">
      <a href="/tokens" class="hover:text-ui-text">Tokens</a>
      <a href="/foundations" class="hover:text-ui-text">Foundations</a>
    </nav>
    <div class="ml-auto flex flex-wrap items-center gap-4 text-ui-sm">
      <!-- A stand-in until ThemeToggle exists. It sets the same state the toggle will. -->
      <label class="flex items-center gap-2">
        <span class="text-ui-muted">Theme</span>
        <select
          bind:value={theme.preference}
          class="h-ui-control-sm rounded-ui-control border-ui border-ui-line-control bg-ui-sunken px-2 capitalize"
        >
          {#each theme.preferences as preference (preference)}
            <option value={preference}>{preference}</option>
          {/each}
        </select>
      </label>
      <label class="flex items-center gap-2">
        <span class="text-ui-muted">Density</span>
        <select
          bind:value={density}
          class="h-ui-control-sm rounded-ui-control border-ui border-ui-line-control bg-ui-sunken px-2"
        >
          <option value="comfortable">Comfortable</option>
          <option value="compact">Compact</option>
        </select>
      </label>
    </div>
  </header>

  <main class="flex flex-1 flex-col gap-ui-gutter">
    {@render children()}
  </main>
</div>
