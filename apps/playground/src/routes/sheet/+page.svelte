<script lang="ts">
  import { Button, Checkbox, Sheet, type SheetCloseReason, TextInput, Tile } from "@privaty/ui";

  const actions = ["Copy link", "Send by mail", "Download as PDF", "Print"];

  let reason = $state("");

  function report(open: boolean, detail: { reason: SheetCloseReason }): void {
    reason = `${open ? "opened" : "closed"}: ${detail.reason}`;
  }
</script>

<h1 class="sr-only">Sheet</h1>

<Tile
  title="A panel from the bottom edge"
  description="Modal, as a dialog is. It is as tall as its content, never taller than most of the viewport, and never wider than a column of text. Escape, the backdrop, the close button and a tap on the handle close it."
>
  <div class="flex flex-wrap items-center gap-3">
    <Sheet title="Share" description="Order 4471, three lines." onopenchange={report}>
      {#snippet trigger({ props })}
        <Button {...props}>Share</Button>
      {/snippet}
      {#snippet children({ close })}
        <div class="grid gap-2">
          {#each actions as action (action)}
            <Button class="justify-start" onclick={close}>{action}</Button>
          {/each}
        </div>
      {/snippet}
    </Sheet>
    <p class="text-ui-sm text-ui-muted">{reason || "Nothing yet"}</p>
  </div>
</Tile>

<Tile
  title="Swiped away"
  description="Drag the handle or the heading down with a mouse, or swipe down anywhere with a finger. Past a third of its height, or in a flick, it closes; short of that it settles back. Escape while dragging cancels the drag and closes nothing."
>
  <div class="flex flex-wrap gap-3">
    <Sheet title="Filters">
      {#snippet trigger({ props })}
        <Button {...props}>Long content</Button>
      {/snippet}
      {#snippet children()}
        <div class="grid gap-3">
          {#each { length: 30 }, index (index)}
            <Checkbox label="Category {index + 1}" />
          {/each}
        </div>
      {/snippet}
      {#snippet footer({ close })}
        <Button onclick={close}>Reset</Button>
        <Button variant="primary" onclick={close}>Apply</Button>
      {/snippet}
    </Sheet>
    <Sheet title="Stays open" closeOnEscape={false} closeOnOutsidePress={false}>
      {#snippet trigger({ props })}
        <Button {...props}>Only its own controls close it</Button>
      {/snippet}
      <p class="text-ui-sm text-ui-muted">
        Escape and the backdrop do nothing here. The close button, the handle and a swipe do.
      </p>
    </Sheet>
  </div>
</Tile>

<Tile
  title="A text field first"
  description="Focus starts on the sheet itself, not in the field: on a phone the keyboard would otherwise cover half of what just opened."
>
  <Sheet title="Rename">
    {#snippet trigger({ props })}
      <Button {...props}>Rename</Button>
    {/snippet}
    {#snippet children()}
      <TextInput label="Name" value="Quarterly report" />
    {/snippet}
    {#snippet footer({ close })}
      <Button variant="primary" onclick={close}>Save</Button>
    {/snippet}
  </Sheet>
</Tile>
