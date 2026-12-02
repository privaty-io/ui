<script lang="ts">
  import { Badge, Button, IconButton, Tile, TileHeader } from "@privaty/ui";
  import Plus from "@lucide/svelte/icons/plus";

  const rows = ["Nordic Supply", "Harbour Freight", "Aalborg Steel", "Kolding Paper"];
</script>

<h1 class="sr-only">Tile</h1>

<Tile
  title="A tile with a title"
  description="The title is a heading and names the tile as a region."
>
  <p>Content sits directly inside the tile, so classes on the tile arrange it.</p>
</Tile>

<div class="grid gap-ui-gutter md:grid-cols-2">
  <Tile title="With something to press">
    {#snippet actions()}
      <IconButton icon={Plus} label="New order" size="sm" />
    {/snippet}
    <p class="mb-2 text-ui-muted">
      Hover this tile, or tab into it: the border warms. The content never changes.
    </p>
    <Button>Press me</Button>
  </Tile>

  <Tile title="Plain content">
    <p class="text-ui-muted">Nothing to focus here, so the pointer does not change the border.</p>
  </Tile>
</div>

<Tile
  title="Flush"
  description="No padding: the header keeps its own, with a hairline below."
  flush
>
  {#snippet actions()}
    <Badge>{rows.length}</Badge>
  {/snippet}
  <ul>
    {#each rows as row (row)}
      <li class="border-b-ui border-ui-line px-3 py-2 last:border-b-0 hover:bg-ui-hover">{row}</li>
    {/each}
  </ul>
</Tile>

<Tile aria-label="Key figures" class="flex flex-wrap gap-8">
  {#each [["Orders", "128"], ["Open", "17"], ["Overdue", "3"]] as [name, figure] (name)}
    <div>
      <div class="text-ui-sm text-ui-muted">{name}</div>
      <div class="text-ui-xl font-ui-strong">{figure}</div>
    </div>
  {/each}
  <p class="basis-full text-ui-sm text-ui-muted">
    No visible heading: this tile is named for assistive technology with aria-label.
  </p>
</Tile>

<Tile>
  <TileHeader title="A header written by hand" description="It names its tile the same way." />
  <p>
    Leave title out and write a TileHeader first when the header needs more than the props give.
  </p>
</Tile>

<Tile title="Inset tiles" description="A box that groups content inside a tile: what a card is.">
  <div class="grid gap-2 md:grid-cols-3">
    <Tile variant="inset" title="Billing">
      <p class="text-ui-sm text-ui-muted">Told apart by tone, not by a second hairline.</p>
    </Tile>
    <Tile variant="inset" title="Shipping">
      <Button size="sm">No hover cue here</Button>
    </Tile>
    <Tile variant="inset" title="Flush" flush>
      <ul>
        {#each rows.slice(0, 2) as row (row)}
          <li class="px-2 py-1 text-ui-sm">{row}</li>
        {/each}
      </ul>
    </Tile>
  </div>
</Tile>
