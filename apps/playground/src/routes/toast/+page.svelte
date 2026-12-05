<script lang="ts">
  import {
    Button,
    Dialog,
    Tile,
    toast,
    type ToastDismissReason,
    type ToasterPlacement,
    type ToastTone,
  } from "@privaty/ui";
  import { toaster } from "#lib/toaster.svelte.js";

  const tones: ToastTone[] = ["neutral", "info", "positive", "warning", "critical"];
  const placements: ToasterPlacement[] = [
    "top-start",
    "top",
    "top-end",
    "bottom-start",
    "bottom",
    "bottom-end",
  ];

  let events = $state<string[]>([]);
  let count = $state(0);

  const wait = (ms: number): Promise<void> =>
    new Promise((resolve) => {
      setTimeout(resolve, ms);
    });
  const note = (what: string) => (detail: { reason: ToastDismissReason }) => {
    events = [`${what}: ${detail.reason}`, ...events].slice(0, 6);
  };

  function undo(): void {
    toast("Supplier deleted", {
      ondismiss: note("Supplier deleted"),
      action: {
        label: "Undo",
        onclick: async () => {
          await wait(900);
          toast("Supplier restored", { tone: "positive" });
        },
      },
    });
  }

  async function upload(fails: boolean): Promise<void> {
    const work = wait(1500).then(() => {
      if (fails) throw new Error("offline");
      return { name: "report.pdf" };
    });
    try {
      await toast.promise(work, {
        loading: "Uploading…",
        success: (result) => `Uploaded ${result.name}`,
        failure: { title: "Upload failed", description: "The server did not answer." },
      });
    } catch {
      // The toast has said so.
    }
  }

  function several(): void {
    for (let index = 0; index < 5; index += 1) {
      count += 1;
      toast(`Message ${String(count)}`, { ondismiss: note(`Message ${String(count)}`) });
    }
  }
</script>

<h1 class="sr-only">Toast</h1>

<Tile
  title="A toast"
  description="A brief message at the edge of the screen. A plain one leaves after five seconds; its time stands still while the pointer or the focus is on it. F8 goes to the newest one and back."
>
  <div class="flex flex-wrap gap-2" data-test="plain">
    <Button onclick={() => toast("Saved", { ondismiss: note("Saved") })}>Saved</Button>
    <Button
      onclick={() =>
        toast({
          title: "Link copied",
          description: "Anyone with the link can view the report.",
          ondismiss: note("Link copied"),
        })}
    >
      With a description
    </Button>
    <Button onclick={undo}>With an action</Button>
    <Button onclick={several}>Five at once</Button>
    <Button onclick={() => toast.dismiss()}>Dismiss all</Button>
  </div>
  <p class="mt-3 text-ui-sm text-ui-muted" data-test="log">
    {events.join(" · ") || "nothing dismissed yet"}
  </p>
</Tile>

<Tile
  title="Tones"
  description="The tone has to be evident from the words too. A critical toast stays until it is dismissed."
>
  <div class="flex flex-wrap gap-2" data-test="tones">
    {#each tones as tone (tone)}
      <Button
        onclick={() =>
          toast({ title: `A ${tone} toast`, description: "With a line under it.", tone })}
      >
        {tone}
      </Button>
    {/each}
  </div>
</Tile>

<Tile
  title="One toast that follows a request"
  description="toast.promise shows a spinner and turns into the result. The same id replaces a toast in place instead of adding one."
>
  <div class="flex flex-wrap gap-2" data-test="promise">
    <Button onclick={() => upload(false)}>Upload</Button>
    <Button onclick={() => upload(true)}>Upload, and fail</Button>
    <Button
      onclick={() =>
        toast("Connection lost", { id: "connection", tone: "warning", duration: Infinity })}
    >
      Connection lost
    </Button>
    <Button onclick={() => toast("Back online", { id: "connection", tone: "positive" })}>
      Back online
    </Button>
    <Button
      onclick={() => toast("Syncing…", { dismissible: false, loading: true, duration: 3000 })}
    >
      Cannot be dismissed, 3 s
    </Button>
  </div>
</Tile>

<Tile
  title="Where they stand"
  description="One toaster, in the root layout. On a narrow screen toasts span the width, one at a time, at the top or the bottom."
>
  <div class="flex flex-wrap gap-2" data-test="placements">
    {#each placements as placement (placement)}
      <Button
        variant={toaster.placement === placement ? "primary" : "secondary"}
        onclick={() => {
          toaster.placement = placement;
          toast(`At ${placement}`);
        }}
      >
        {placement}
      </Button>
    {/each}
  </div>
</Tile>

<Tile
  title="Over a dialog"
  description="A toast raised while a dialog is open is seen, can be pressed, and is reached with F8. Tab past the last toast goes back into the dialog."
>
  <div data-test="dialog">
    <Dialog title="Rename the supplier" description="A toast can be raised from in here.">
      {#snippet trigger({ props })}
        <Button {...props}>Open a dialog</Button>
      {/snippet}
      <div class="flex flex-wrap gap-2">
        <Button onclick={() => toast("Saved from the dialog")}>Raise a toast</Button>
        <Button onclick={undo}>One with an action</Button>
      </div>
    </Dialog>
  </div>
</Tile>
