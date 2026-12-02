<script lang="ts">
  import { Badge, IconButton, Tile, TileHeader } from "@privaty/ui";
  import Plus from "@lucide/svelte/icons/plus";
  import RefreshCw from "@lucide/svelte/icons/refresh-cw";
</script>

<h1 class="sr-only">TileHeader</h1>

<div class="grid gap-ui-gutter md:grid-cols-2">
  <Tile>
    <TileHeader title="Without actions" />
    <p class="text-ui-muted">The row is as tall as a small control either way.</p>
  </Tile>
  <Tile>
    <TileHeader title="With actions">
      {#snippet actions()}
        <IconButton icon={RefreshCw} label="Refresh" size="sm" />
        <IconButton icon={Plus} label="New order" size="sm" />
      {/snippet}
    </TileHeader>
    <p class="text-ui-muted">So headers line up across a row of tiles.</p>
  </Tile>
</div>

<Tile class="max-w-sm">
  <TileHeader
    title="A long title that does not fit on the one line a header has"
    description="A long title is cut off with an ellipsis. The actions never shrink or wrap away, and the description wraps under both."
  >
    {#snippet actions()}
      <IconButton icon={Plus} label="New order" size="sm" />
    {/snippet}
  </TileHeader>
</Tile>

<Tile>
  <TileHeader headingLevel={3}>
    {#snippet title()}
      Open orders <Badge>12</Badge>
    {/snippet}
  </TileHeader>
  <p class="text-ui-muted">The title as a snippet, and a level 3 heading.</p>
</Tile>

<div class="rounded-ui-surface border-ui border-dashed border-ui-line-control p-3">
  <TileHeader title="Outside a tile" description="It is a heading row and nothing more." />
</div>
