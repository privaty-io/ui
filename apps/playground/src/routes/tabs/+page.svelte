<script lang="ts">
  import { Badge, Button, type Size, Tab, Tabs, TextInput, Tile } from "@privaty/ui";
  import Clock from "@lucide/svelte/icons/clock";
  import FileText from "@lucide/svelte/icons/file-text";
  import Receipt from "@lucide/svelte/icons/receipt";

  const sizes: Size[] = ["sm", "md", "lg"];
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  let tab = $state<string | null>(null);
  let month = $state<string | null>("October");
  let events = $state<string[]>([]);
  let extra = $state(false);
  let history = $state(true);
  let invoiced = $state(false);
  let submitted = $state("");

  function log(line: string): void {
    events = [line, ...events].slice(0, 4);
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    submitted = JSON.stringify([...new FormData(event.currentTarget)]);
  }
</script>

<h1 class="sr-only">Tabs</h1>

{#snippet issues()}
  Issues <Badge tone="critical">4</Badge>
{/snippet}

<Tile
  title="Panels that share one place"
  description="One tab stop. The arrow keys move to the next tab and select it, and wrap at the ends; Home and End go to the ends. Tab goes on into the panel. Without a value the first enabled tab is shown, and the value is not written until a tab is picked."
>
  <Tabs
    bind:value={tab}
    aria-label="Order"
    onvaluechange={(value) => {
      log(`change ${String(value)}`);
    }}
  >
    <Tab value="details" label="Details" icon={FileText}>
      <p>The order as it was placed. This panel has nothing to stop at, so Tab stops at it.</p>
    </Tab>
    <Tab value="history" label="History" icon={Clock}>
      <div class="flex flex-wrap items-center gap-3">
        <p>What happened to it since.</p>
        <Button size="sm">Show all</Button>
      </div>
    </Tab>
    <Tab value="invoices" label="Invoices" icon={Receipt} disabled={!invoiced}>
      <p>Its invoices.</p>
    </Tab>
    <Tab value="notes" label="Notes">
      <TextInput label="Note" placeholder="Unmounted with its panel" />
    </Tab>
  </Tabs>
  <div class="mt-4 flex flex-wrap items-center gap-3 text-ui-sm text-ui-muted">
    <Button
      size="sm"
      onclick={() => {
        tab = "notes";
      }}>Set to Notes</Button
    >
    <Button
      size="sm"
      onclick={() => {
        tab = "missing";
      }}>Set to one that is not there</Button
    >
    <Button
      size="sm"
      onclick={() => {
        invoiced = !invoiced;
      }}>Invoices {invoiced ? "off" : "on"}</Button
    >
    <span data-test="value">value: {JSON.stringify(tab)}</span>
    <span data-test="log">{events.join(" · ") || "nothing yet"}</span>
  </div>
</Tile>

<Tile
  title="Variants"
  description="A line under the selected tab, or the selected tab filled. Both mark it with a shape, which slides to the next."
>
  <div class="grid gap-8 sm:grid-cols-2">
    <Tabs aria-label="Line">
      <Tab value="a" label="Overview"><p>Line: overview.</p></Tab>
      <Tab value="b" label="Activity"><p>Line: activity.</p></Tab>
      <Tab value="c" label="Settings"><p>Line: settings.</p></Tab>
    </Tabs>
    <Tabs aria-label="Pill" variant="pill">
      <Tab value="a" label="Overview"><p>Pill: overview.</p></Tab>
      <Tab value="b" label="Activity"><p>Pill: activity.</p></Tab>
      <Tab value="c" label="Settings" disabled><p>Pill: settings.</p></Tab>
    </Tabs>
  </div>
</Tile>

<Tile
  title="Vertical"
  description="The list stands beside the panels, and the arrows that move are up and down."
>
  <div class="grid gap-8 sm:grid-cols-2">
    <Tabs aria-label="Vertical line" orientation="vertical">
      <Tab value="a" label="General"><p>General settings.</p></Tab>
      <Tab value="b" label="Notifications"><p>When to be told.</p></Tab>
      <Tab value="c" label="Access"><p>Who gets in.</p></Tab>
    </Tabs>
    <Tabs aria-label="Vertical pill" orientation="vertical" variant="pill">
      <Tab value="a" label="General"><p>General settings.</p></Tab>
      <Tab value="b" label="Notifications"><p>When to be told.</p></Tab>
      <Tab value="c" label="Access"><p>Who gets in.</p></Tab>
    </Tabs>
  </div>
</Tile>

<Tile
  title="Manual activation"
  description="The arrow keys move focus and select nothing. Enter or Space selects. For panels that are expensive to show."
>
  <Tabs aria-label="Manual" activation="manual">
    <Tab value="a" label="First"><p>The first panel.</p></Tab>
    <Tab value="b" label="Second"><p>The second panel.</p></Tab>
    <Tab value="c" label="Third"><p>The third panel.</p></Tab>
  </Tabs>
</Tile>

<Tile title="Sizes" description="A tab is as tall as a button of the same size.">
  <div class="grid gap-6">
    {#each sizes as size (size)}
      <div class="flex flex-wrap items-start gap-4" data-test="row-{size}">
        <Button {size}>Button</Button>
        <Tabs aria-label="Size {size}" {size} variant="pill">
          <Tab value="a" label="One"><p>{size}</p></Tab>
          <Tab value="b" label="Two"><p>{size}</p></Tab>
        </Tabs>
        <Tabs aria-label="Line, size {size}" {size}>
          <Tab value="a" label="One"><p>{size}</p></Tab>
          <Tab value="b" label="Two"><p>{size}</p></Tab>
        </Tabs>
      </div>
    {/each}
  </div>
</Tile>

<Tile
  title="When the tabs do not fit"
  description="The list scrolls along its axis and fades at an edge with more beyond it. It keeps the selected and the focused tab in view, and never wraps."
>
  <div class="grid gap-8 sm:grid-cols-2">
    <div class="w-72" data-test="narrow">
      <Tabs aria-label="Month" bind:value={month}>
        {#each months as name (name)}
          <Tab value={name} label={name}><p>{name}</p></Tab>
        {/each}
      </Tabs>
      <div class="mt-3 flex items-center gap-3 text-ui-sm text-ui-muted">
        <Button
          size="sm"
          onclick={() => {
            month = "January";
          }}>January</Button
        >
        <Button
          size="sm"
          onclick={() => {
            month = "December";
          }}>December</Button
        >
      </div>
    </div>
    <div data-test="low">
      <Tabs aria-label="Month, vertical" orientation="vertical" variant="pill" class="h-40">
        {#each months as name (name)}
          <Tab value={name} label={name}><p>{name}</p></Tab>
        {/each}
      </Tabs>
    </div>
  </div>
</Tile>

<Tile
  title="Tabs that come and go"
  description="A tab that is added takes the place it is written at, in the list and for the arrow keys. When the selected tab goes, the first enabled tab is shown."
>
  <Tabs aria-label="Changing">
    {#if extra}
      <Tab value="first" label="Added first"><p>Added before the others.</p></Tab>
    {/if}
    <Tab value="a" label="Alpha"><p>Alpha.</p></Tab>
    {#if history}
      <Tab value="b" label="Beta"><p>Beta. Remove this tab while it is selected.</p></Tab>
    {/if}
    <Tab value="c" label="Gamma"><p>Gamma.</p></Tab>
  </Tabs>
  <div class="mt-4 flex flex-wrap gap-3">
    <Button
      size="sm"
      onclick={() => {
        extra = !extra;
      }}>{extra ? "Remove" : "Add"} a first tab</Button
    >
    <Button
      size="sm"
      onclick={() => {
        history = !history;
      }}>{history ? "Remove" : "Add"} Beta</Button
    >
  </div>
</Tile>

<Tile
  title="Panels that stay"
  description="With keepMounted every panel is in the page from the start, the inactive ones hidden. What was typed is still there, and a form over several tabs submits all of it."
>
  <form class="grid gap-4" onsubmit={submit}>
    <Tabs aria-label="Customer" keepMounted>
      <Tab value="who" label="Who">
        <TextInput label="Name" name="name" />
      </Tab>
      <Tab value="where" label="Where">
        <TextInput label="City" name="city" />
      </Tab>
    </Tabs>
    <div class="flex items-center gap-3">
      <Button type="submit" variant="primary">Submit</Button>
      <span class="text-ui-sm text-ui-muted" data-test="submitted">{submitted}</span>
    </div>
  </form>
</Tile>

<Tile
  title="A label of your own"
  description="The label can be a snippet, for a count beside the text."
>
  <Tabs aria-label="Project" variant="pill">
    <Tab value="code" label="Code"><p>Code.</p></Tab>
    <Tab value="issues" label={issues}><p>Four issues.</p></Tab>
  </Tabs>
</Tile>

<Tile title="Right to left" description="The list runs the other way, and so do the arrows.">
  <div dir="rtl" data-test="rtl">
    <Tabs aria-label="Right to left">
      <Tab value="a" label="First"><p>First.</p></Tab>
      <Tab value="b" label="Second"><p>Second.</p></Tab>
      <Tab value="c" label="Third"><p>Third.</p></Tab>
    </Tabs>
  </div>
</Tile>
