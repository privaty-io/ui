<!-- Internal. One run through the tabs of a `Tabs`: every `Tab` inside is told which. -->
<script lang="ts">
  import type { Snippet } from "svelte";
  import { setPass, type TabsPass } from "./tabs-root.svelte.js";

  interface Props {
    pass: TabsPass;
    children: Snippet;
  }

  const { pass, children }: Props = $props();

  // svelte-ignore state_referenced_locally
  setPass(pass);
</script>

{@render children()}
