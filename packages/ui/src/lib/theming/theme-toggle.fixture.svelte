<!-- A theme toggle next to the provider that applies what it sets. -->
<script lang="ts">
  import type { IconSource } from "../types.js";
  import ThemeProvider from "./theme-provider.svelte";
  import ThemeToggle from "./theme-toggle.svelte";

  interface Props {
    themes?: string[];
    icons?: Record<string, IconSource>;
    onclick?: (event: MouseEvent) => void;
  }

  const { themes, icons, onclick }: Props = $props();
</script>

<ThemeProvider {themes} />
<ThemeToggle {icons} {onclick} />
