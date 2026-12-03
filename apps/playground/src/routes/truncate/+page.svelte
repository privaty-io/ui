<script lang="ts">
  import { Button, Link, Tile, Truncate } from "@privaty/ui";

  const supplier = "Nordic Paper and Packaging Supplies of Greater Copenhagen";
  const note =
    "Delivered in two parts: the first pallet on Monday before noon, the rest when the truck from the second warehouse has been unloaded and checked against the order.";
  const rows = [
    "INV-2026-000471-Nordic-Paper-and-Packaging",
    "INV-2026-000472-Harbor-Tools",
    "INV-2026-000473-Kiln-and-Clay-Ceramics-Workshop",
  ];
</script>

<h1 class="sr-only">Truncate</h1>

<Tile
  title="One line"
  description="Drag the corner of the box. While the text is clipped it is a tab stop and shows the whole text in a tooltip, on hover and on focus; when it fits it is plain text. On a touch screen a tap opens it in place."
>
  <div
    class="max-w-full resize-x overflow-auto rounded-ui-control border-ui border-ui-line p-3"
    style="width: 16rem"
  >
    <Truncate>{supplier}</Truncate>
  </div>
</Tile>

<Tile title="Several lines" description="The ellipsis is on the last line that is shown.">
  <div class="grid max-w-md gap-4">
    <Truncate lines={2}>{note}</Truncate>
    <Truncate lines={3}>{note}</Truncate>
  </div>
</Tile>

<Tile
  title="As the label of a link or a button"
  description="The link or the button is the tab stop and shows the tooltip. The text adds no stop of its own."
>
  <div class="flex flex-wrap items-center gap-4">
    <Link href="#orders" class="block max-w-48"><Truncate>{supplier}</Truncate></Link>
    <Button class="max-w-48"><Truncate>{supplier}</Truncate></Button>
  </div>
</Tile>

<Tile
  title="In a list"
  description="With focusable off, a column of clipped texts adds no tab stops. The tooltip still shows on hover."
>
  <ul class="flex max-w-64 flex-col gap-1">
    {#each rows as row (row)}
      <li><Truncate focusable={false} class="text-ui-sm">{row}</Truncate></li>
    {/each}
  </ul>
</Tile>

<Tile title="Text that fits" description="No tooltip, no tab stop: it is plain text.">
  <div class="max-w-md"><Truncate>Short</Truncate></div>
</Tile>
