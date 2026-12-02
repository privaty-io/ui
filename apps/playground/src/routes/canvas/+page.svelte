<script lang="ts">
  import { Canvas, Tile } from "@privaty/ui";
</script>

<h1 class="sr-only">Canvas</h1>

<Tile
  title="A canvas with no classes"
  description="A grid of one column: tiles stack, with the gutter between them and around them."
  flush
>
  <Canvas>
    <Tile>One</Tile>
    <Tile>Two</Tile>
  </Canvas>
</Tile>

<Tile
  title="Arranged with grid utilities"
  description="Columns, rows and areas are classes on the canvas."
  flush
>
  <Canvas class="h-64 grid-cols-[10rem_1fr] grid-rows-[auto_1fr]">
    <Tile class="col-span-2">Header</Tile>
    <Tile>Filters</Tile>
    <Tile class="overflow-auto">
      <p class="h-96">A tall tile scrolls inside the canvas; the canvas does not grow.</p>
    </Tile>
  </Canvas>
</Tile>

<Tile title="As a wrapping row" description="Any display utility replaces the default grid." flush>
  <Canvas class="flex flex-wrap">
    {#each ["Open", "Shipped", "Returned", "Cancelled"] as name (name)}
      <Tile class="min-w-40 flex-1">
        <span class="text-ui-sm text-ui-muted">{name}</span>
        <div class="text-ui-xl font-ui-strong">{name.length * 7}</div>
      </Tile>
    {/each}
  </Canvas>
</Tile>

<Tile
  title="Its own frame"
  description="--ui-canvas-padding changes the frame alone; --ui-gutter changes both."
  flush
>
  <div class="grid grid-cols-2">
    <Canvas style="--ui-canvas-padding: 0">
      <Tile>No frame</Tile>
      <Tile>Gutter kept</Tile>
    </Canvas>
    <Canvas style="--ui-gutter: 1rem">
      <Tile>Wide gutter</Tile>
      <Tile>and frame</Tile>
    </Canvas>
  </div>
</Tile>
