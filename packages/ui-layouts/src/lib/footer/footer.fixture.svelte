<script lang="ts">
  import "../testing/tailwind.fixture.css";
  import { Link, Tile } from "@privaty/ui";
  import Footer from "./footer.svelte";
  import type { FooterPage } from "./footer.fixture.js";

  const { width = "40rem", trailing = false, role, label }: FooterPage = $props();
</script>

{#snippet end()}<span data-test="end">Synced a minute ago</span>{/snippet}

<div style:width class="p-2">
  <Footer {role} aria-label={label} trailing={trailing ? end : undefined}>
    Fromage HQ back office, <Link href="/terms" data-test="terms">terms</Link>
  </Footer>
  <Tile data-test="tile">A tile</Tile>
</div>
