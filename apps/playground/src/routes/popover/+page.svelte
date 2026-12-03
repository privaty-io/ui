<script lang="ts">
  import {
    Button,
    Checkbox,
    getUiViewport,
    type Placement,
    Popover,
    type PopoverCloseReason,
    Switch,
    TextInput,
    Tile,
  } from "@privaty/ui";

  const sides: Placement[] = ["top", "right", "bottom", "left"];
  const aligned: Placement[] = ["bottom-start", "bottom-end", "top-start", "top-end"];

  const viewport = getUiViewport();

  let reason = $state("");
  let controlled = $state(false);
  let dirty = $state(false);
  let editing = $state(false);
  let name = $state("");
  let point = $state<{ x: number; y: number } | null>(null);

  function report(open: boolean, detail: { reason: PopoverCloseReason }): void {
    reason = `${open ? "opened" : "closed"}: ${detail.reason}`;
  }

  function place(event: MouseEvent): void {
    point = { x: event.clientX, y: event.clientY };
  }
</script>

<h1 class="sr-only">Popover</h1>

<Tile
  title="A panel beside its trigger"
  description="It opens in the top layer and does not block the page. Escape, a press outside, tabbing out and the Done button each close it, and the page says why."
>
  <div class="flex flex-wrap items-center gap-3">
    <Popover title="Filters" onopenchange={report}>
      {#snippet trigger({ props })}
        <Button {...props}>Filters</Button>
      {/snippet}
      {#snippet children({ close })}
        <div class="grid w-64 gap-3">
          <TextInput label="Name" bind:value={name} />
          <Checkbox label="Only mine" />
          <Switch label="Include archived" />
          <div class="flex justify-end gap-2">
            <Button onclick={close}>Cancel</Button>
            <Button variant="primary" onclick={close}>Done</Button>
          </div>
        </div>
      {/snippet}
    </Popover>
    <Button>A button beside it</Button>
    <p class="text-ui-sm text-ui-muted">{reason || "Nothing yet"}</p>
  </div>
</Tile>

<Tile
  title="Placement"
  description="Twelve placements. It flips to the other side where it does not fit, and slides along its anchor to stay in the viewport."
>
  <div class="flex flex-wrap gap-3">
    {#each [...sides, ...aligned] as placement (placement)}
      <Popover title={placement} {placement}>
        {#snippet trigger({ props })}
          <Button {...props} size="sm">{placement}</Button>
        {/snippet}
        <p class="w-48 text-ui-sm text-ui-muted">Asked for {placement}.</p>
      </Popover>
    {/each}
    <Popover title="As wide as its trigger" placement="bottom-start" matchAnchorWidth>
      {#snippet trigger({ props })}
        <Button {...props} size="sm">A long trigger to match the width of</Button>
      {/snippet}
      <p class="text-ui-sm text-ui-muted">At least as wide.</p>
    </Popover>
  </div>
</Tile>

<Tile
  title="One inside another"
  description="Escape closes the inner one first. A press in the inner one is not outside the outer one. Opening a popover that is not inside the open one closes it."
>
  <div class="flex flex-wrap gap-3">
    <Popover title="Outer">
      {#snippet trigger({ props })}
        <Button {...props}>Outer</Button>
      {/snippet}
      <div class="grid w-56 gap-3">
        <p class="text-ui-sm text-ui-muted">The outer panel.</p>
        <Popover title="Inner" placement="right-start">
          {#snippet trigger({ props })}
            <Button {...props}>Inner</Button>
          {/snippet}
          <div class="grid w-48 gap-2">
            <p class="text-ui-sm text-ui-muted">The inner panel.</p>
            <Button>A button</Button>
          </div>
        </Popover>
      </div>
    </Popover>
    <Popover title="Another">
      {#snippet trigger({ props })}
        <Button {...props}>Another</Button>
      {/snippet}
      <p class="w-48 text-ui-sm text-ui-muted">Not inside the first.</p>
    </Popover>
  </div>
</Tile>

<Tile
  title="Following its anchor"
  description="Scroll the box: the panel follows, hides while its trigger is out of view, and comes back with it. While focus is inside, it stays at the nearest edge."
>
  <div class="h-48 overflow-auto rounded-ui-control border-ui border-ui-line p-4">
    <div class="grid h-[40rem] content-center justify-items-start gap-3">
      <Popover title="In a scrolling box" closeOnFocusOut={false} closeOnOutsidePress={false}>
        {#snippet trigger({ props })}
          <Button {...props}>Open, then scroll</Button>
        {/snippet}
        <div class="grid w-56 gap-2">
          <TextInput label="Type here" />
        </div>
      </Popover>
    </div>
  </div>
</Tile>

<Tile
  title="From code, and refusing to close"
  description="The first is opened by the page and attached to the point that was pressed. The second stays open while it has unsaved text: the binding refuses."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <div>
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions
           (a demonstration of attaching to a point; the page has no keyboard path to it) -->
      <div
        class="grid h-32 place-items-center rounded-ui-control border-ui border-dashed border-ui-line text-ui-sm text-ui-muted"
        onclick={(event) => {
          place(event);
          controlled = true;
        }}
      >
        Press anywhere in here
      </div>
      <Popover bind:open={controlled} anchor={point} aria-label="Details" placement="bottom-start">
        <p class="w-48 text-ui-sm text-ui-muted">
          Attached to {point?.x}, {point?.y}.
        </p>
      </Popover>
    </div>
    <div>
      <Popover
        title="Unsaved"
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
        {#snippet children({ close })}
          <div class="grid w-56 gap-3">
            <Checkbox label="I have unsaved changes" bind:checked={dirty} />
            <Button onclick={close}>Close</Button>
          </div>
        {/snippet}
      </Popover>
    </div>
  </div>
</Tile>

<Tile
  title="As a sheet"
  description="On a viewport narrower than the compact breakpoint a popover opens as a sheet from the bottom edge, with the same content: there is no room beside a trigger on a phone. The first one decides by the viewport as it opens; the others are told."
>
  <div class="flex flex-wrap gap-3">
    <Popover title="Filters">
      {#snippet trigger({ props })}
        <Button {...props}>By the viewport</Button>
      {/snippet}
      <div class="grid gap-2 sm:w-56">
        <TextInput label="Name" />
        <Checkbox label="Only mine" />
      </div>
    </Popover>
    <Popover title="Filters" presentation="sheet">
      {#snippet trigger({ props })}
        <Button {...props}>Always a sheet</Button>
      {/snippet}
      <div class="grid gap-2">
        <TextInput label="Name" />
        <Checkbox label="Only mine" />
      </div>
    </Popover>
    <Popover title="Filters" presentation="popover">
      {#snippet trigger({ props })}
        <Button {...props}>Always a popover</Button>
      {/snippet}
      <div class="grid w-56 gap-2">
        <TextInput label="Name" />
        <Checkbox label="Only mine" />
      </div>
    </Popover>
  </div>
  <p class="mt-3 text-ui-sm text-ui-muted" data-test="viewport">
    This viewport is {viewport.compact ? "compact" : "not compact"}, and its pointer is
    {viewport.coarsePointer ? "coarse" : "fine"}.
  </p>
</Tile>
