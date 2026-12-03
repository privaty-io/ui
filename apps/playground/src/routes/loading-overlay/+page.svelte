<script lang="ts">
  import {
    Button,
    Checkbox,
    Dialog,
    LoadingOverlay,
    Popover,
    Switch,
    TextInput,
    Tile,
  } from "@privaty/ui";

  const orders = [
    "4471 Nordic Paper",
    "4472 Harbor Tools",
    "4473 Kiln and Clay",
    "4474 Elm Street",
  ];

  let reloading = $state(false);
  let quick = $state(false);
  let tall = $state(false);
  let outer = $state(false);
  let inner = $state(false);
  let first = $state(true);

  function load(set: (loading: boolean) => void, time: number): void {
    set(true);
    setTimeout(() => {
      set(false);
    }, time);
  }
</script>

<h1 class="sr-only">LoadingOverlay</h1>

<Tile
  title="A region that reloads"
  description="The content stays where it is, dimmed and out of reach, so nothing jumps. Focus that was inside waits on the region and goes back when the load ends."
>
  <div class="grid gap-3">
    <LoadingOverlay
      loading={reloading}
      label="Loading orders"
      doneLabel="Orders loaded"
      aria-label="Orders"
    >
      <div class="grid gap-2">
        <TextInput label="Search" />
        {#each orders as order (order)}
          <Checkbox label={order} />
        {/each}
        <div>
          <Button onclick={() => load((next) => (reloading = next), 2000)}
            >Reload from inside</Button
          >
        </div>
      </div>
    </LoadingOverlay>
    <div class="flex flex-wrap gap-3">
      <Button onclick={() => load((next) => (reloading = next), 2000)}>Reload for 2 s</Button>
    </div>
  </div>
</Tile>

<Tile
  title="A quick reload"
  description="The content is out of reach at once, but the veil only shows after the spinner delay. A reload that is over before that shows nothing and announces nothing."
>
  <div class="grid gap-3">
    <LoadingOverlay loading={quick} aria-label="Figures">
      <p class="text-ui-sm text-ui-muted">Revenue 48 200 · Orders 311 · Returns 4</p>
    </LoadingOverlay>
    <div><Button onclick={() => load((next) => (quick = next), 80)}>Reload for 80 ms</Button></div>
  </div>
</Tile>

<Tile
  title="Loading from the start"
  description="Rendered on the server already loading: the veil is there with the page, with nothing to wait out."
>
  <div class="grid gap-3">
    <LoadingOverlay loading={first} aria-label="Report">
      <p class="text-ui-sm text-ui-muted">Last quarter's report, being read again.</p>
    </LoadingOverlay>
    <Switch label="Loading" bind:checked={first} />
  </div>
</Tile>

<Tile
  title="Inside another, and with layers"
  description="One veil shows: the outermost. A popup opened from inside closes when loading starts; a dialog opened from inside stays in use."
>
  <div class="grid gap-3">
    <LoadingOverlay loading={outer} aria-label="Order">
      <div class="grid gap-3">
        <div class="flex flex-wrap gap-3">
          <Popover title="More">
            {#snippet trigger({ props })}
              <Button {...props}>A popover</Button>
            {/snippet}
            <p class="w-48 text-ui-sm text-ui-muted">Closes when the region starts to load.</p>
          </Popover>
          <Dialog title="Order 4471">
            {#snippet trigger({ props })}
              <Button {...props}>A dialog</Button>
            {/snippet}
            {#snippet children()}
              <div class="grid gap-3">
                <p class="text-ui-sm text-ui-muted">
                  Reload the region behind this dialog. The dialog stays in use.
                </p>
                <div>
                  <Button onclick={() => load((next) => (outer = next), 3000)}>Reload behind</Button
                  >
                </div>
              </div>
            {/snippet}
          </Dialog>
        </div>
        <LoadingOverlay loading={inner} aria-label="Lines">
          <p class="rounded-ui-control border-ui border-ui-line p-3 text-ui-sm text-ui-muted">
            Three lines, with a veil of their own when only they reload.
          </p>
        </LoadingOverlay>
      </div>
    </LoadingOverlay>
    <div class="flex flex-wrap gap-3">
      <Button onclick={() => load((next) => (outer = next), 3000)}>Reload all for 3 s</Button>
      <Button onclick={() => load((next) => (inner = next), 5000)}>Reload the lines for 5 s</Button>
    </div>
  </div>
</Tile>

<Tile
  title="Taller than the viewport"
  description="The spinner stands in the middle of what can be seen of the region, and follows as the page scrolls."
>
  <div class="grid gap-3">
    <Switch label="Loading" bind:checked={tall} />
    <LoadingOverlay loading={tall} aria-label="Long list">
      <div class="grid gap-2">
        {#each { length: 60 }, index (index)}
          <p class="text-ui-sm text-ui-muted">Row {index + 1}</p>
        {/each}
      </div>
    </LoadingOverlay>
  </div>
</Tile>
