<script lang="ts">
  import {
    announce,
    Button,
    Checkbox,
    Dialog,
    type DialogCloseReason,
    type DialogSize,
    Popover,
    TextInput,
    Textarea,
    Tile,
    tooltip,
  } from "@privaty/ui";

  const sizes: DialogSize[] = ["sm", "md", "lg"];

  let reason = $state("");
  let sent = $state("");
  let editing = $state(false);
  let dirty = $state(false);
  let fromCode = $state(false);

  function report(open: boolean, detail: { reason: DialogCloseReason }): void {
    reason = `${open ? "opened" : "closed"}: ${detail.reason}`;
  }

  function send(event: SubmitEvent & { currentTarget: HTMLFormElement }, close: () => void): void {
    event.preventDefault();
    sent = String(new FormData(event.currentTarget).get("email"));
    announce(`Invitation sent to ${sent}`);
    close();
  }
</script>

<h1 class="sr-only">Dialog</h1>

<Tile
  title="Something to deal with before going on"
  description="The page behind is inert and does not scroll. Escape, a press on the backdrop, the close button and Cancel each close it, and focus returns to the button."
>
  <div class="flex flex-wrap items-center gap-3">
    <Dialog
      title="Invite a colleague"
      description="They get an email with a link."
      onopenchange={report}
    >
      {#snippet trigger({ props })}
        <Button {...props}>Invite</Button>
      {/snippet}
      {#snippet children({ close })}
        <form id="invite" class="grid gap-3" onsubmit={(event) => send(event, close)}>
          <TextInput label="Email" name="email" type="email" required />
          <Textarea label="A note" rows={3} />
          <Checkbox label="Make them an administrator" />
        </form>
      {/snippet}
      {#snippet footer({ close })}
        <Button onclick={close}>Cancel</Button>
        <Button variant="primary" type="submit" form="invite">Send invite</Button>
      {/snippet}
    </Dialog>
    <p class="text-ui-sm text-ui-muted">
      {reason || "Nothing yet"}{sent ? `, last sent to ${sent}` : ""}
    </p>
  </div>
</Tile>

<Tile title="Width" description="Three sizes, each limited by the viewport.">
  <div class="flex flex-wrap gap-3">
    {#each sizes as size (size)}
      <Dialog title="Size {size}" {size}>
        {#snippet trigger({ props })}
          <Button {...props}>{size}</Button>
        {/snippet}
        <p class="text-ui-sm text-ui-muted">As wide as {size} allows.</p>
      </Dialog>
    {/each}
  </div>
</Tile>

{#snippet paragraphs(text: string)}
  <div class="grid gap-3 text-ui-sm text-ui-muted">
    {#each { length: 30 }, index (index)}
      <p>Paragraph {index + 1}. {text}</p>
    {/each}
  </div>
{/snippet}

<Tile
  title="Taller than the screen"
  description="A dialog is as tall as its content. In the middle while it fits, from the top when it does not, and then it scrolls as a whole, its header and footer with it. A height limit of its own makes the body scroll between the two instead."
>
  <div class="flex flex-wrap gap-3">
    <Dialog title="Terms" description="Scroll to read all of it.">
      {#snippet trigger({ props })}
        <Button {...props}>A long one</Button>
      {/snippet}
      {@render paragraphs("The dialog scrolls, and the page behind it does not.")}
      {#snippet footer({ close })}
        <Button variant="primary" onclick={close}>Accept</Button>
      {/snippet}
    </Dialog>
    <Dialog title="Terms" description="The actions stay in sight." class="max-h-full">
      {#snippet trigger({ props })}
        <Button {...props}>With a height limit</Button>
      {/snippet}
      {@render paragraphs("The body scrolls, between a header and a footer that stay.")}
      {#snippet footer({ close })}
        <Button variant="primary" onclick={close}>Accept</Button>
      {/snippet}
    </Dialog>
    <Dialog title="A long form" description="The last field is under the fold.">
      {#snippet trigger({ props })}
        <Button {...props}>A long form</Button>
      {/snippet}
      <div class="grid gap-3">
        {#each { length: 14 }, index (index)}
          <TextInput label="Field {index + 1}" />
        {/each}
      </div>
      {#snippet footer({ close })}
        <Button onclick={close}>Cancel</Button>
        <Button variant="primary" onclick={close}>Save</Button>
      {/snippet}
    </Dialog>
  </div>
</Tile>

<Tile
  title="Layers inside a dialog"
  description="A dialog over a dialog, and a popover and a tooltip inside one. Escape closes one level at a time."
>
  <Dialog title="Outer">
    {#snippet trigger({ props })}
      <Button {...props}>Open</Button>
    {/snippet}
    <div class="flex flex-wrap gap-3">
      <Dialog title="Inner" size="sm">
        {#snippet trigger({ props })}
          <Button {...props}>Another dialog</Button>
        {/snippet}
        <p class="text-ui-sm text-ui-muted">The one below is inert until this closes.</p>
      </Dialog>
      <Popover title="A popover">
        {#snippet trigger({ props })}
          <Button {...props} {@attach tooltip("Opens beside the button")}>A popover</Button>
        {/snippet}
        <div class="grid w-48 gap-2">
          <TextInput label="Inside" />
        </div>
      </Popover>
    </div>
  </Dialog>
</Tile>

<Tile
  title="From code, and refusing to close"
  description="The first has no trigger. The second stays open while it has unsaved changes: the binding refuses."
>
  <div class="flex flex-wrap gap-3">
    <Button onclick={() => (fromCode = true)}>Open from code</Button>
    <Dialog title="Opened from code" bind:open={fromCode} size="sm">
      <p class="text-ui-sm text-ui-muted">Nothing here takes focus but the close button.</p>
    </Dialog>
    <Dialog
      title="Edit supplier"
      bind:open={
        () => editing,
        (next) => {
          if (next || !dirty) editing = next;
        }
      }
    >
      {#snippet trigger({ props })}
        <Button {...props}>Edit</Button>
      {/snippet}
      <Checkbox label="I have unsaved changes" bind:checked={dirty} />
    </Dialog>
  </div>
</Tile>
