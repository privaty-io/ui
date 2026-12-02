<!-- The arrangements a tile is tested in: named by its title, by a header written by hand, nested. -->
<script lang="ts">
  import Button from "../button/button.svelte";
  import TileHeader from "../tile-header/tile-header.svelte";
  import Tile from "./tile.svelte";

  const { twoHeaders = false }: { twoHeaders?: boolean } = $props();
</script>

<!-- Without the transition, a cue on the border is there the moment it applies. -->
<Tile data-test="titled" class="transition-none" title="Orders" description="This month">
  {#snippet actions()}<Button size="sm">Refresh</Button>{/snippet}
  <p data-test="titled-body">Body</p>
</Tile>

<Tile data-test="by-hand" class="transition-none">
  <TileHeader title="Written by hand" />
  {#if twoHeaders}<TileHeader title="One too many" />{/if}
  <p>Body</p>
</Tile>

<Tile data-test="plain" class="transition-none"><p>No header</p></Tile>

<Tile data-test="flush" flush title="Flush"><p>Edge to edge</p></Tile>

<Tile data-test="outer" class="transition-none" title="Outer">
  <Tile data-test="inset" variant="inset" title="Inner">
    <Button>Inside</Button>
  </Tile>
</Tile>
