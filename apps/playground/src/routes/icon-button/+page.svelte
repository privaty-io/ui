<script lang="ts">
  import { IconButton, type IconButtonVariant, type Size, Tile } from "@privaty/ui";
  import Pencil from "@lucide/svelte/icons/pencil";
  import Trash from "@lucide/svelte/icons/trash-2";
  import Ellipsis from "@lucide/svelte/icons/ellipsis";

  const variants: IconButtonVariant[] = ["primary", "secondary", "ghost"];
  const sizes: Size[] = ["sm", "md", "lg"];

  let loading = $state(false);

  function wait(milliseconds: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, milliseconds);
    });
  }
</script>

<h1 class="sr-only">IconButton</h1>

<Tile
  title="Variants and tones"
  description="Always square, always named. The name is the label; the tooltip that shows it arrives with Tooltip."
>
  <div class="flex flex-wrap items-center gap-3">
    {#each variants as variant (variant)}
      <IconButton {variant} icon={Pencil} label="Edit supplier" />
      <IconButton {variant} tone="critical" icon={Trash} label="Delete supplier" />
      <IconButton {variant} icon={Ellipsis} label="More actions" disabled />
    {/each}
  </div>
</Tile>

<Tile title="Sizes" description="As tall as a button of the same size, so they line up in a row.">
  <div class="flex flex-wrap items-center gap-3">
    <IconButton icon={Pencil} label="Edit" variant="secondary" />
    {#each sizes as size (size)}
      <IconButton {size} icon={Pencil} label="Edit" variant="secondary" />
    {/each}
  </div>
</Tile>

<Tile title="Loading" description="The spinner takes the icon's place.">
  <div class="flex flex-wrap items-center gap-3">
    <IconButton icon={Trash} label="Delete" variant="secondary" loading />
    <IconButton icon={Trash} label="Delete" {loading} onclick={() => wait(1500)} />
    <IconButton
      icon={Pencil}
      label="Toggle loading"
      variant="primary"
      onclick={() => (loading = !loading)}
    />
  </div>
</Tile>
