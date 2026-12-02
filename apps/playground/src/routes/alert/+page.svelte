<script lang="ts">
  import { Alert, type AlertTone, Button, Link, Tile } from "@privaty/ui";
  import Sparkles from "@lucide/svelte/icons/sparkles";

  const tones: AlertTone[] = ["neutral", "accent", "info", "positive", "warning", "critical"];

  let showTip = $state(true);
  let failed = $state(false);
  let saved = $state(false);
</script>

<h1 class="sr-only">Alert</h1>

<Tile title="Tones" description="Soft, the default, and outline.">
  <div class="grid gap-2 lg:grid-cols-2">
    {#each tones as tone (tone)}
      <Alert {tone} title="A {tone} alert">The tone has to be evident from the words too.</Alert>
      <Alert {tone} variant="outline" title="A {tone} alert">On the plain surface.</Alert>
    {/each}
  </div>
</Tile>

<Tile title="Content" description="Title only, body only, both, actions, and another icon or none.">
  <div class="grid gap-2">
    <Alert tone="positive" title="Import finished" />
    <Alert tone="info">Tip: paste a spreadsheet to import many rows at once.</Alert>
    <Alert tone="warning" title="Your trial ends in 3 days">
      After that the workspace becomes read-only until a plan is chosen. Nothing is deleted, and
      everything comes back the moment a plan is active.
      {#snippet actions()}
        <Link href="/alert" variant="secondary" size="sm">Choose a plan</Link>
        <Button variant="ghost" size="sm">Remind me later</Button>
      {/snippet}
    </Alert>
    <Alert tone="accent" icon={Sparkles} title="A different icon" />
    <Alert tone="critical" icon={null} title="No icon">Could not reach the server.</Alert>
  </div>
</Tile>

<Tile
  title="Dismissible"
  description="The close button sets open to false. Focus moves on to the next thing that can take it."
>
  <div class="grid gap-2">
    <Alert tone="info" dismissible bind:open={showTip}>
      Tip: paste a spreadsheet to import many rows at once.
    </Alert>
    <div class="flex items-center gap-3">
      <Button onclick={() => (showTip = true)} disabled={showTip}>Show the tip again</Button>
      <span class="text-ui-sm text-ui-muted">open: {showTip}</span>
    </div>
  </div>
</Tile>

<Tile
  title="Announced when it appears"
  description="An alert that is on the page from the start is read where it stands. One that appears later is announced: at once for the critical tone, politely for the others."
>
  <div class="grid gap-2">
    <div class="flex flex-wrap gap-3">
      <Button onclick={() => (failed = !failed)}>{failed ? "Clear" : "Fail"} a save</Button>
      <Button onclick={() => (saved = !saved)}>{saved ? "Clear" : "Finish"} a save</Button>
    </div>
    {#if failed}
      <Alert tone="critical" title="Could not save the supplier">
        The VAT number is already in use.
      </Alert>
    {/if}
    {#if saved}
      <Alert tone="positive" title="Supplier saved" />
    {/if}
  </div>
</Tile>
