<script lang="ts">
  import { Button, type LabelPlacement, type Size, Switch, Tile } from "@privaty/ui";
  import { onMount } from "svelte";

  const placements: LabelPlacement[] = ["end", "start", "top", "hidden"];
  const sizes: Size[] = ["sm", "md", "lg"];

  let notify = $state(true);
  let isPublic = $state(false);
  let backups = $state(true);
  let twoFactor = $state(false);
  let saving = $state(false);
  let received = $state("");
  let submitted = $state("");

  function wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, ms);
    });
  }

  async function save(): Promise<void> {
    await wait(1200);
  }

  async function fail(): Promise<void> {
    await wait(1200);
    throw new Error("Could not save");
  }

  // The new state shows only once it is saved: the binding refuses the write and saves first.
  async function request(next: boolean): Promise<void> {
    saving = true;
    await wait(1200);
    twoFactor = next;
    saving = false;
  }

  // A save that fails still reaches the page. Here the page shows it, where a project would
  // have its error reporting.
  function show(event: PromiseRejectionEvent): void {
    event.preventDefault();
    received = String(event.reason);
  }

  onMount(() => {
    window.addEventListener("unhandledrejection", show);
    return () => window.removeEventListener("unhandledrejection", show);
  });

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    submitted = JSON.stringify([...new FormData(event.currentTarget)]);
  }
</script>

<h1 class="sr-only">Switch</h1>

<Tile
  title="On or off, at once"
  description="The track, the label and Space each toggle it. Enter does not."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <div class="grid content-start gap-3">
      <Switch label="Email notifications" bind:checked={notify} />
      <Switch label="Weekly summary" description="Every Monday morning" />
    </div>
    <div class="grid content-start gap-2 text-ui-sm text-ui-muted">
      <p>notifications: {notify}</p>
      <div>
        <Button size="sm" onclick={() => (notify = !notify)}>Toggle from outside</Button>
      </div>
    </div>
  </div>
</Tile>

<Tile
  title="Saving"
  description="A handler that returns a promise keeps the switch busy until it settles. The thumb moves at once, the spinner comes after a moment, and a save that fails puts the switch back and says so."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <div class="grid content-start gap-3">
      <Switch
        label="Public"
        description="The save takes a second"
        bind:checked={isPublic}
        oncheckedchange={save}
      />
      <Switch
        label="Nightly backups"
        description="This save fails"
        bind:checked={backups}
        oncheckedchange={fail}
      />
      <Switch
        label="Two-factor authentication"
        description="Moves only once it is saved"
        bind:checked={() => twoFactor, request}
        loading={saving}
      />
      <Switch label="Loading, set from outside" checked loading />
    </div>
    <div class="grid content-start gap-2 text-ui-sm text-ui-muted">
      <p>public: {isPublic}, backups: {backups}, two-factor: {twoFactor}</p>
      <p>The page received: {received || "nothing yet"}</p>
    </div>
  </div>
</Tile>

<Tile
  title="Label placement"
  description="At the end by default, whatever the config says. At the start, the label takes the room and the switch stands at the end of the row, as in a list of settings."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <div class="grid content-start gap-3">
      {#each placements as placement (placement)}
        <Switch label="Placement {placement}" labelPlacement={placement} />
      {/each}
    </div>
    <div class="grid content-start gap-3">
      <Switch label="Compact mode" labelPlacement="start" checked />
      <Switch label="Show line numbers" description="In every code block" labelPlacement="start" />
      <Switch label="Wrap long lines" labelPlacement="start" error="Not available on this plan" />
    </div>
  </div>
</Tile>

<Tile
  title="States"
  description="Read-only can be focused and is submitted, and a press does nothing."
>
  <div class="grid gap-3 sm:grid-cols-3">
    <Switch label="Disabled" disabled />
    <Switch label="Disabled, on" checked disabled />
    <Switch label="Invalid" error="Turn this on to go on" />
    <Switch label="Read-only" readonly />
    <Switch label="Read-only, on" checked readonly />
    <Switch label="Required" required />
  </div>
</Tile>

<Tile title="Sizes" description="The track and the label follow the size.">
  <div class="flex flex-wrap items-start gap-6">
    {#each sizes as size (size)}
      <Switch label="Size {size}" {size} checked />
      <Switch label="Size {size}, loading" {size} loading />
    {/each}
  </div>
</Tile>

<Tile
  title="In a form"
  description="On, it submits its name and value. Off, it submits nothing. Reset returns to the default."
>
  <form class="grid gap-3 sm:max-w-sm" onsubmit={submit}>
    <Switch label="Newsletter" name="newsletter" />
    <Switch label="Reminders" name="reminders" value="yes" checked />
    <div class="flex gap-2">
      <Button type="submit" variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
    <p class="text-ui-sm text-ui-muted">Submitted: {submitted || "nothing yet"}</p>
  </form>
</Tile>
