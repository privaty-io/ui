<script lang="ts">
  import { Button, ConfirmDialog, type ConfirmDialogCloseReason, Tile } from "@privaty/ui";

  let reason = $state("");
  let outcome = $state("");

  function report(open: boolean, detail: { reason: ConfirmDialogCloseReason }): void {
    reason = `${open ? "opened" : "closed"}: ${detail.reason}`;
  }

  function wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, ms);
    });
  }

  async function save(): Promise<void> {
    await wait(1500);
    outcome = "saved";
  }

  async function refuse(): Promise<boolean> {
    await wait(1500);
    outcome = "the server said no";
    return false;
  }
</script>

<h1 class="sr-only">ConfirmDialog</h1>

<Tile
  title="A question before something happens"
  description="Focus starts on Cancel, so a stray Enter changes nothing. Escape cancels; a press on the backdrop does not."
>
  <div class="flex flex-wrap items-center gap-3">
    <ConfirmDialog
      title="Publish this page?"
      description="It becomes visible to everyone with the link."
      confirmLabel="Publish"
      onconfirm={() => (outcome = "published")}
      oncancel={() => (outcome = "cancelled")}
      onopenchange={report}
    >
      {#snippet trigger({ props })}
        <Button {...props}>Publish</Button>
      {/snippet}
    </ConfirmDialog>
    <ConfirmDialog
      tone="critical"
      title="Delete supplier?"
      description="Its three invoices are deleted with it. This cannot be undone."
      confirmLabel="Delete supplier"
      onconfirm={() => (outcome = "deleted")}
      onopenchange={report}
    >
      {#snippet trigger({ props })}
        <Button {...props} tone="critical">Delete</Button>
      {/snippet}
      <ul class="list-disc ps-5 text-ui-sm text-ui-muted">
        <li>Invoice 2041</li>
        <li>Invoice 2042</li>
        <li>Invoice 2050</li>
      </ul>
    </ConfirmDialog>
    <p class="text-ui-sm text-ui-muted">
      {reason || "Nothing yet"}{outcome ? `, ${outcome}` : ""}
    </p>
  </div>
</Tile>

<Tile
  title="While it confirms"
  description="A handler that returns a promise keeps the dialog busy: nothing dismisses it, and it closes when the work is done. One that resolves false keeps it open."
>
  <div class="flex flex-wrap gap-3">
    <ConfirmDialog title="Save the changes?" confirmLabel="Save" onconfirm={save}>
      {#snippet trigger({ props })}
        <Button {...props}>Takes a moment</Button>
      {/snippet}
    </ConfirmDialog>
    <ConfirmDialog title="Send it again?" confirmLabel="Send" onconfirm={refuse}>
      {#snippet trigger({ props })}
        <Button {...props}>Is refused</Button>
      {/snippet}
    </ConfirmDialog>
  </div>
</Tile>

<Tile
  title="Type to confirm"
  description="The confirm action stays back until the field holds the phrase. Pasting works, and Enter in the field confirms once it matches."
>
  <ConfirmDialog
    tone="critical"
    title="Delete the workspace?"
    description="Everything in it is deleted for all its members."
    confirmLabel="Delete workspace"
    confirmPhrase="Acme Corp"
    onconfirm={() => (outcome = "workspace deleted")}
  >
    {#snippet trigger({ props })}
      <Button {...props} tone="critical">Delete workspace</Button>
    {/snippet}
  </ConfirmDialog>
</Tile>
