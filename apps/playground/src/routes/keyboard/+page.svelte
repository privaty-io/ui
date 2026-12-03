<script lang="ts">
  import {
    Button,
    Dialog,
    Drawer,
    Popover,
    Sheet,
    Switch,
    Textarea,
    TextInput,
    Tile,
  } from "@privaty/ui";
  import { paintProbe } from "#lib/paint-probe.js";
  import ViewportReadout from "#lib/ViewportReadout.svelte";

  let more = $state(false);
  let probe = $state(false);

  $effect((): (() => void) | undefined => (probe ? paintProbe() : undefined));
</script>

{#snippet fields()}
  <div class="grid gap-3">
    <TextInput label="First" />
    <ViewportReadout />
    {#if more}
      <Textarea label="Notes" rows={4} />
      <TextInput label="Last" />
    {/if}
  </div>
{/snippet}

<h1 class="sr-only">On-screen keyboard</h1>

<Tile
  title="A field in each modal"
  description="For a phone. A sheet and a drawer stand on an edge of the screen and stay above the keyboard. A dialog stands in the middle of the room the keyboard leaves, and scrolls as a whole when it is taller than that. The page behind does not move. The numbers are what the browser reports at that moment."
>
  <div class="grid gap-4">
    <div class="grid gap-2">
      <Switch
        label="More fields"
        description="Taller than what the keyboard leaves."
        bind:checked={more}
      />
      <Switch
        label="Paint probe"
        description="Two blocks across the end of what a fixed element can reach, one in the page and one in the top layer. A screenshot with the page scrolled up for a field shows which of them is drawn above the keyboard."
        bind:checked={probe}
      />
    </div>
    <div class="flex flex-wrap gap-3">
      <Sheet title="Sheet" description="From the bottom edge.">
        {#snippet trigger({ props })}
          <Button {...props}>Sheet</Button>
        {/snippet}
        {@render fields()}
        {#snippet footer({ close })}
          <Button variant="primary" onclick={close}>Done</Button>
        {/snippet}
      </Sheet>
      <Popover title="Popover">
        {#snippet trigger({ props })}
          <Button {...props}>Popover</Button>
        {/snippet}
        {@render fields()}
      </Popover>
      <Drawer title="Drawer" description="At the right edge.">
        {#snippet trigger({ props })}
          <Button {...props}>Drawer</Button>
        {/snippet}
        {@render fields()}
        {#snippet footer({ close })}
          <Button variant="primary" onclick={close}>Done</Button>
        {/snippet}
      </Drawer>
      <Drawer title="Drawer" description="At the bottom edge." side="bottom">
        {#snippet trigger({ props })}
          <Button {...props}>Bottom drawer</Button>
        {/snippet}
        {@render fields()}
        {#snippet footer({ close })}
          <Button variant="primary" onclick={close}>Done</Button>
        {/snippet}
      </Drawer>
      <Dialog title="Dialog" description="In the middle.">
        {#snippet trigger({ props })}
          <Button {...props}>Dialog</Button>
        {/snippet}
        {@render fields()}
        {#snippet footer({ close })}
          <Button variant="primary" onclick={close}>Done</Button>
        {/snippet}
      </Dialog>
    </div>
  </div>
</Tile>

<Tile
  title="What the browser reports"
  description="The same numbers with nothing open, and a field in the page itself: the browser scrolls the page for this one, as it does on any site."
>
  <div class="grid gap-3">
    <ViewportReadout />
    <TextInput label="A field in the page" />
  </div>
</Tile>
