<script lang="ts">
  import Bold from "@lucide/svelte/icons/bold";
  import Italic from "@lucide/svelte/icons/italic";
  import Link from "@lucide/svelte/icons/link";
  import Strikethrough from "@lucide/svelte/icons/strikethrough";
  import Underline from "@lucide/svelte/icons/underline";
  import {
    Button,
    IconButton,
    Kbd,
    type Placement,
    Popover,
    Tile,
    Tooltip,
    tooltip,
  } from "@privaty/ui";

  const placements: Placement[] = ["top", "right", "bottom", "left", "top-start", "bottom-end"];
  const tools = [
    { icon: Bold, label: "Bold" },
    { icon: Italic, label: "Italic" },
    { icon: Underline, label: "Underline" },
    { icon: Strikethrough, label: "Strikethrough" },
    { icon: Link, label: "Insert link" },
  ];

  let reason = $state("");
</script>

<h1 class="sr-only">Tooltip</h1>

<Tile
  title="A hint on hover and on keyboard focus"
  description="It opens once the pointer has rested, at once on Tab, and never on touch. Escape, a press on the trigger, leaving and moving focus away each close it."
>
  <div class="flex flex-wrap items-center gap-3">
    <Tooltip
      onopenchange={(open, detail) => (reason = `${open ? "opened" : "closed"}: ${detail.reason}`)}
    >
      {#snippet trigger({ props })}
        <Button {...props}>Save</Button>
      {/snippet}
      Saves the page <Kbd>Ctrl</Kbd>
      <Kbd>S</Kbd>
    </Tooltip>
    <Button {@attach tooltip("The attachment form: plain text on any element")}>Share</Button>
    <Tooltip>
      {#snippet trigger({ props })}
        <Button {...props}>A long one</Button>
      {/snippet}
      Long text wraps at the bubble's maximum width, and the bubble stays inside the viewport whatever
      side it was asked for.
    </Tooltip>
    <p class="text-ui-sm text-ui-muted">{reason || "Nothing yet"}</p>
  </div>
</Tile>

<Tile
  title="Along a toolbar"
  description="An icon button shows its label as a tooltip. The first waits; while one shows, and for a moment after, the next opens at once."
>
  <div class="flex flex-wrap items-center gap-1">
    {#each tools as tool (tool.label)}
      <IconButton icon={tool.icon} label={tool.label} />
    {/each}
    <IconButton icon={Link} label="No tooltip on this one" tooltip={false} />
    <IconButton icon={Bold} label="Disabled" disabled />
  </div>
</Tile>

<Tile
  title="Placement"
  description="Above by default. It flips and slides at the edges as a popover does."
>
  <div class="flex flex-wrap gap-3">
    {#each placements as placement (placement)}
      <Button {@attach tooltip(`Asked for ${placement}`, { placement })}>{placement}</Button>
    {/each}
  </div>
</Tile>

<Tile
  title="On the trigger of something else"
  description="The attachment adds listeners of its own, so it goes on a popover's trigger. The hint stays away while the popover is open."
>
  <Popover title="Filters">
    {#snippet trigger({ props })}
      <Button {...props} {@attach tooltip("Filter the list")}>Filters</Button>
    {/snippet}
    <div class="grid w-56 gap-2">
      <p class="text-ui-sm text-ui-muted">A tooltip inside a popover closes nothing.</p>
      <div>
        <Button {@attach tooltip("Clears every filter")}>Clear</Button>
      </div>
    </div>
  </Popover>
</Tile>

<Tile
  title="For assistive technology"
  description="The hint describes its trigger by default. It can name it instead, for a trigger with no text, or say nothing where the page says it already."
>
  <div class="flex flex-wrap items-center gap-3">
    <Tooltip>
      {#snippet trigger({ props })}
        <Button {...props}>Described</Button>
      {/snippet}
      A description
    </Tooltip>
    <Tooltip relation="none">
      {#snippet trigger({ props })}
        <Button {...props}>Decorative</Button>
      {/snippet}
      Said nowhere but here
    </Tooltip>
    <Tooltip disabled>
      {#snippet trigger({ props })}
        <Button {...props}>Disabled tooltip</Button>
      {/snippet}
      Never shown
    </Tooltip>
  </div>
</Tile>
