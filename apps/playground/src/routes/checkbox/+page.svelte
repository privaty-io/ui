<script lang="ts">
  import { Button, Checkbox, type LabelPlacement, Link, type Size, Tile } from "@privaty/ui";
  import ConfigRegion from "#lib/ConfigRegion.svelte";

  const placements: LabelPlacement[] = ["end", "start", "top", "hidden", "floating"];
  const sizes: Size[] = ["sm", "md", "lg"];
  const rows = ["Invoices", "Orders", "Returns"];

  let remember = $state(false);
  let updates = $state(true);
  let accepted = $state(false);
  let selected = $state<string[]>(["Orders"]);
  let events = $state<string[]>([]);
  let submitted = $state("");

  const all = $derived(selected.length === rows.length);
  const some = $derived(selected.length > 0 && !all);

  function log(line: string): void {
    events = [line, ...events].slice(0, 5);
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    submitted = JSON.stringify([...new FormData(event.currentTarget)]);
  }
</script>

<h1 class="sr-only">Checkbox</h1>

<Tile
  title="A yes or a no"
  description="The box, the label and Space each toggle it. A link inside the label works on its own."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <div class="grid content-start gap-3">
      <Checkbox label="Remember me" bind:checked={remember} />
      <Checkbox
        label="Send me product updates"
        description="About one email a month"
        bind:checked={updates}
      />
      <Checkbox bind:checked={accepted} required>
        {#snippet label()}I accept the <Link href="#terms">terms</Link>{/snippet}
      </Checkbox>
    </div>
    <div class="grid content-start gap-2 text-ui-sm text-ui-muted">
      <p>remember: {remember}, updates: {updates}, accepted: {accepted}</p>
      <div>
        <Button size="sm" onclick={() => (remember = !remember)}>Toggle "Remember me"</Button>
      </div>
    </div>
  </div>
</Tile>

<Tile
  title="The mixed state"
  description="A box that stands for several others shows a dash while some of them are checked. Pressing it then checks them all."
>
  <div class="grid gap-2">
    <Checkbox
      label="All documents"
      checked={all}
      indeterminate={some}
      oncheckedchange={(checked) => (selected = checked ? [...rows] : [])}
    />
    <div class="ms-6 grid gap-2">
      {#each rows as row (row)}
        <Checkbox
          label={row}
          checked={selected.includes(row)}
          oncheckedchange={(checked) =>
            (selected = checked ? [...selected, row] : selected.filter((other) => other !== row))}
        />
      {/each}
    </div>
  </div>
</Tile>

<Tile
  title="Label placement"
  description="The label stays beside the box whatever a form or the config says: the second row stands in a config that puts labels on top. Floating has no box to float in and renders as end."
>
  <div class="grid gap-4">
    <div class="grid gap-4 sm:grid-cols-5">
      {#each placements as placement (placement)}
        <Checkbox
          label={placement}
          labelPlacement={placement}
          description={placement === "hidden" ? undefined : "With a description"}
        />
      {/each}
    </div>
    <ConfigRegion config={{ field: { labelPlacement: "top" } }}>
      <Checkbox label="Still at the end" />
    </ConfigRegion>
    <div class="max-w-xs">
      <Checkbox
        label="A label that is long enough to wrap onto a second line keeps its box on the first line"
        error="The messages line up with the label's text"
      />
    </div>
  </div>
</Tile>

<Tile
  title="States"
  description="Read-only can be focused and is submitted, and a press does nothing. Disabled is neither."
>
  <div class="grid gap-3 sm:grid-cols-3">
    <Checkbox label="Disabled" disabled />
    <Checkbox label="Disabled, checked" checked disabled />
    <Checkbox label="Disabled, mixed" indeterminate disabled />
    <Checkbox label="Read-only" readonly />
    <Checkbox label="Read-only, checked" checked readonly />
    <Checkbox label="Read-only, mixed" indeterminate readonly />
    <Checkbox label="Invalid" error="Accept the terms to go on" />
    <Checkbox label="Invalid, checked" checked error="This cannot be combined" />
    <Checkbox label="Required" required />
  </div>
</Tile>

<Tile title="Sizes" description="The box and the label follow the size.">
  <div class="flex flex-wrap items-start gap-6">
    {#each sizes as size (size)}
      <Checkbox label="Size {size}" {size} checked />
    {/each}
  </div>
</Tile>

<Tile
  title="Change and commit"
  description="Both fire with a press, and neither when the value is set from outside."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <Checkbox
      label="Subscribe"
      oncheckedchange={(checked) => log(`change ${checked}`)}
      onvaluecommit={(checked) => log(`commit ${checked}`)}
    />
    <ul class="text-ui-sm text-ui-muted">
      {#each events as line, index (index)}<li>{line}</li>{:else}<li>Nothing yet</li>{/each}
    </ul>
  </div>
</Tile>

<Tile
  title="In a form"
  description="Checked, it submits its name and value. Unchecked, it submits nothing. Reset returns to the default."
>
  <form class="grid gap-3 sm:max-w-sm" onsubmit={submit}>
    <Checkbox label="Remember me" name="remember" />
    <Checkbox label="Product updates" name="updates" value="yes" checked />
    <Checkbox label="Read-only, checked" name="locked" checked readonly />
    <Checkbox label="Disabled, checked" name="off" checked disabled />
    <div class="flex gap-2">
      <Button type="submit" variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
    <p class="text-ui-sm text-ui-muted">Submitted: {submitted || "nothing yet"}</p>
  </form>
</Tile>
