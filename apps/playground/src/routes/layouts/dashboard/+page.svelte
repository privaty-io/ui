<script lang="ts">
  import { Button, Progress, Tile } from "@privaty/ui";
  import { Page } from "@privaty/ui-layouts";

  const shelves = [
    ["Shelf A", 82],
    ["Shelf B", 47],
    ["Shelf C", 64],
    ["Shelf D", 12],
  ] as const;
</script>

<Page
  bare
  title="Dashboard"
  description="A page without a tile: its own tiles stand on the canvas"
  class="grid grid-cols-3 content-start gap-ui-gutter max-ui-compact:grid-cols-1"
  classes={{ header: "mb-0 px-1 pt-1" }}
>
  {#snippet actions()}
    <Button>Refresh</Button>
  {/snippet}

  {#each [["Stock", "1 284 wheels"], ["Orders", "37 open"], ["Deliveries", "4 today"]] as [name, figure] (name)}
    <Tile title={name}>
      <div class="text-ui-xl font-ui-strong">{figure}</div>
    </Tile>
  {/each}
  <Tile title="Shelves" class="col-span-2 max-ui-compact:col-span-1">
    <div class="grid gap-3">
      {#each shelves as [name, value] (name)}
        <Progress label={name} {value} />
      {/each}
    </div>
  </Tile>
  <Tile title="Notes">
    <p class="text-ui-muted">
      With <code>bare</code> the page is still the main area, still fills its space and still scrolls
      inside. The arrangement is a class on the page.
    </p>
  </Tile>
</Page>
