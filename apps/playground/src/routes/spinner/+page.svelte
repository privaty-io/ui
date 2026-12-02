<script lang="ts">
  import { Button, type Size, Spinner, Tile } from "@privaty/ui";

  const sizes: Size[] = ["sm", "md", "lg"];

  let searching = $state(false);
</script>

<h1 class="sr-only">Spinner</h1>

<Tile title="Sizes" description="Without a size it is as large as an icon in a control.">
  <div class="flex flex-wrap items-center gap-6">
    <span class="flex items-center gap-2"><Spinner aria-hidden="true" /> from density</span>
    {#each sizes as size (size)}
      <span class="flex items-center gap-2"><Spinner {size} aria-hidden="true" /> {size}</span>
    {/each}
    <span class="flex items-center gap-2 text-ui-critical">
      <Spinner aria-hidden="true" /> takes the text color
    </span>
  </div>
</Tile>

<Tile
  title="Announced"
  description="A spinner that appears is announced once, with its label. With aria-hidden it is a picture only, for where the text beside it already says it."
>
  <div class="flex flex-wrap items-center gap-4">
    <Button onclick={() => (searching = !searching)}>{searching ? "Stop" : "Start"} a search</Button
    >
    {#if searching}
      <Spinner label="Searching orders" />
      <span class="text-ui-sm text-ui-muted">A screen reader hears "Searching orders".</span>
    {/if}
  </div>
  <p class="mt-3 flex items-center gap-2 text-ui-muted">
    <Spinner aria-hidden="true" /> Saving…
  </p>
</Tile>

<Tile title="Slower" description="--ui-spinner-duration is one full turn.">
  <Spinner size="lg" aria-hidden="true" style="--ui-spinner-duration: 3s" />
</Tile>
