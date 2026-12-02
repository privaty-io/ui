<script lang="ts">
  import { Tile, ToggleButton, type ToggleButtonVariant } from "@privaty/ui";
  import Archive from "@lucide/svelte/icons/archive";
  import Bold from "@lucide/svelte/icons/bold";
  import Italic from "@lucide/svelte/icons/italic";
  import Pin from "@lucide/svelte/icons/pin";

  const variants: ToggleButtonVariant[] = ["primary", "secondary", "ghost"];

  let showArchived = $state(false);
  let bold = $state(true);
  let italic = $state(false);
  let pinned = $state(false);
  let refused = $state(0);
</script>

<h1 class="sr-only">ToggleButton</h1>

<Tile
  title="Pressed and not"
  description="The pressed state changes the boundary or the weight as well as the color."
>
  <div class="grid gap-3">
    {#each variants as variant (variant)}
      <div class="flex flex-wrap items-center gap-3">
        <ToggleButton {variant}>{variant}</ToggleButton>
        <ToggleButton {variant} pressed>Pressed</ToggleButton>
        <ToggleButton {variant} tone="critical" pressed>Critical</ToggleButton>
        <ToggleButton {variant} pressed disabled>Disabled</ToggleButton>
        <ToggleButton {variant} pressed loading>Loading</ToggleButton>
      </div>
    {/each}
  </div>
</Tile>

<Tile title="Bound" description="The state is a bindable prop.">
  <div class="flex flex-wrap items-center gap-3">
    <ToggleButton bind:pressed={showArchived} icon={Archive}>Show archived</ToggleButton>
    <span class="text-ui-sm text-ui-muted">showArchived: {showArchived}</span>
  </div>
</Tile>

<Tile title="Icon only" description="Square, and named by its label.">
  <div class="flex flex-wrap items-center gap-1">
    <ToggleButton variant="ghost" icon={Bold} label="Bold" bind:pressed={bold} />
    <ToggleButton variant="ghost" icon={Italic} label="Italic" bind:pressed={italic} />
    <span class="ml-3 text-ui-sm text-ui-muted">bold: {bold}, italic: {italic}</span>
  </div>
</Tile>

<Tile
  title="Controlled"
  description="A function binding can refuse a change: this one lets every second press through."
>
  <div class="flex flex-wrap items-center gap-3">
    <ToggleButton
      icon={Pin}
      bind:pressed={
        () => pinned,
        (next) => {
          refused += 1;
          if (refused % 2 === 0) pinned = next;
        }
      }
    >
      Pin panel
    </ToggleButton>
    <span class="text-ui-sm text-ui-muted">pinned: {pinned}</span>
  </div>
</Tile>
