<script lang="ts">
  import {
    Button,
    Checkbox,
    Drawer,
    type DrawerCloseReason,
    type DrawerSize,
    type Side,
    Switch,
    TextInput,
    Tile,
  } from "@privaty/ui";

  const sides: Side[] = ["right", "left", "top", "bottom"];
  const sizes: DrawerSize[] = ["sm", "md", "lg"];

  let reason = $state("");

  function report(open: boolean, detail: { reason: DrawerCloseReason }): void {
    reason = `${open ? "opened" : "closed"}: ${detail.reason}`;
  }
</script>

<h1 class="sr-only">Drawer</h1>

<Tile
  title="A panel at the edge"
  description="Modal, as a dialog is: the page behind is inert. It slides in from its side, and Escape, the backdrop and the close button close it. With a finger it can be swiped back to its edge."
>
  <div class="flex flex-wrap items-center gap-3">
    <Drawer title="Filters" description="Narrow the list down." onopenchange={report}>
      {#snippet trigger({ props })}
        <Button {...props}>Filters</Button>
      {/snippet}
      {#snippet children()}
        <div class="grid gap-3">
          <TextInput label="Name" />
          <Checkbox label="Only mine" />
          <Switch label="Include archived" />
          {#each { length: 24 }, index (index)}
            <Checkbox label="Category {index + 1}" />
          {/each}
        </div>
      {/snippet}
      {#snippet footer({ close })}
        <Button onclick={close}>Reset</Button>
        <Button variant="primary" onclick={close}>Apply</Button>
      {/snippet}
    </Drawer>
    <p class="text-ui-sm text-ui-muted">{reason || "Nothing yet"}</p>
  </div>
</Tile>

<Tile title="Sides" description="Each edge. At the top and the bottom the size is a height.">
  <div class="flex flex-wrap gap-3">
    {#each sides as side (side)}
      <Drawer title="At the {side}" {side} size="sm">
        {#snippet trigger({ props })}
          <Button {...props}>{side}</Button>
        {/snippet}
        <p class="text-ui-sm text-ui-muted">Attached to the {side} edge.</p>
      </Drawer>
    {/each}
  </div>
</Tile>

<Tile
  title="Sizes"
  description="Never wider than the viewport less a strip of backdrop. On a narrow viewport a side drawer takes all of that."
>
  <div class="flex flex-wrap gap-3">
    {#each sizes as size (size)}
      <Drawer title="Size {size}" {size}>
        {#snippet trigger({ props })}
          <Button {...props}>{size}</Button>
        {/snippet}
        <p class="text-ui-sm text-ui-muted">As wide as {size} allows.</p>
      </Drawer>
    {/each}
  </div>
</Tile>
