<script lang="ts">
  import { Button, Divider, Tile } from "@privaty/ui";
</script>

<h1 class="sr-only">Divider</h1>

<Tile title="Horizontal" description="A full-width hairline with no margin of its own.">
  <div class="grid gap-3">
    <p>Above the line.</p>
    <Divider />
    <p>Below the line.</p>
    <Divider>Optional details</Divider>
    <p>A divider with text is named by it.</p>
  </div>
</Tile>

<Tile title="Vertical" description="Stretches to the height of the row it is in.">
  <div class="flex items-center gap-2">
    <Button variant="ghost">Bold</Button>
    <Button variant="ghost">Italic</Button>
    <Divider orientation="vertical" />
    <Button variant="ghost">Link</Button>
  </div>
</Tile>

<Tile title="On a hovered row" description="One step past the hover wash, so it stays visible.">
  <ul>
    {#each ["First", "Second", "Third"] as row (row)}
      <li class="hover:bg-ui-hover">
        <div class="px-2 py-2">{row}</div>
        <Divider aria-hidden="true" />
      </li>
    {/each}
  </ul>
</Tile>

<Tile title="Recolored" description="--ui-divider-color on one instance.">
  <Divider style="--ui-divider-color: var(--ui-critical)">Danger zone</Divider>
</Tile>
