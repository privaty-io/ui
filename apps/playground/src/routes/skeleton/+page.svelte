<script lang="ts">
  import { Button, Skeleton, Tile } from "@privaty/ui";

  let loading = $state(true);
</script>

<h1 class="sr-only">Skeleton</h1>

<Tile
  title="Shapes"
  description="A block, a circle, and text that takes the room real lines would."
>
  <div class="grid gap-4">
    <Skeleton />
    <Skeleton class="h-24" />
    <div class="flex items-center gap-3">
      <Skeleton variant="circle" />
      <Skeleton variant="circle" class="size-14" />
      <Skeleton variant="text" class="w-40" />
    </div>
    <Skeleton variant="text" lines={3} class="max-w-prose" />
  </div>
</Tile>

<Tile
  title="Swapping in the real text"
  description="Nothing below moves: each skeleton line is one line box of the text it stands for."
>
  <Button class="mb-3" onclick={() => (loading = !loading)}>
    {loading ? "Finish loading" : "Load again"}
  </Button>
  <section aria-busy={loading} class="max-w-prose">
    {#if loading}
      <Skeleton variant="text" lines={3} />
    {:else}
      <p>
        Suppliers you add show up here, with the orders placed with each of them and the state those
        orders are in. A supplier that has not been used for a year is archived, and can be brought
        back at any time from the archive.
      </p>
    {/if}
  </section>
  <p class="mt-3 text-ui-sm text-ui-muted">This line stays where it is.</p>
</Tile>
