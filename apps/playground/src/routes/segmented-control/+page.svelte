<script lang="ts">
  import {
    Badge,
    Button,
    type LabelPlacement,
    SegmentedControl,
    type Size,
    TextInput,
    Tile,
  } from "@privaty/ui";
  import AlignCenter from "@lucide/svelte/icons/align-center";
  import AlignLeft from "@lucide/svelte/icons/align-left";
  import AlignRight from "@lucide/svelte/icons/align-right";
  import Columns from "@lucide/svelte/icons/columns-3";
  import List from "@lucide/svelte/icons/list";
  import Table from "@lucide/svelte/icons/table";

  const placements: LabelPlacement[] = ["top", "start", "end", "hidden"];
  const sizes: Size[] = ["sm", "md", "lg"];

  const periods = ["Day", "Week", "Month"];
  const views = [
    { value: "list", label: "List", icon: List, description: "One row for each order" },
    { value: "board", label: "Board", icon: Columns, description: "A column for each status" },
    { value: "table", label: "Table", icon: Table },
  ];
  const alignments = [
    { value: "left", label: "Left", icon: AlignLeft },
    { value: "center", label: "Center", icon: AlignCenter },
    { value: "right", label: "Right", icon: AlignRight },
  ];
  const statuses = [
    { value: "open", label: "Open", count: 12 },
    { value: "waiting", label: "Waiting", count: 3 },
    { value: "closed", label: "Closed", count: 148 },
  ];
  const plans = [
    { value: 1, label: "Starter" },
    { value: 2, label: "Team" },
    { value: 3, label: "Company", disabled: true },
    { value: 4, label: "Enterprise" },
  ];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];

  let period = $state<string | null>(null);
  let view = $state<string | null>("board");
  let alignment = $state<string | null>("left");
  let status = $state<string | null>("open");
  let plan = $state<number | null>(2);
  let month = $state<string | null>("Sep");
  let unit = $state<string | null>("Week");
  let events = $state<string[]>([]);
  let submitted = $state("");

  function log(line: string): void {
    events = [line, ...events].slice(0, 4);
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    submitted = JSON.stringify([...new FormData(event.currentTarget)]);
  }
</script>

<h1 class="sr-only">SegmentedControl</h1>

<Tile
  title="One of a few"
  description="One tab stop. The arrow keys move to the next segment and choose it, and wrap at the ends; Home and End go to the ends. Nothing is chosen until the user chooses, and then one always is."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <SegmentedControl
      label="Period"
      options={periods}
      bind:value={period}
      onvaluechange={(value) => log(`change ${value}`)}
      onvaluecommit={(value) => log(`commit ${value}`)}
    />
    <div class="grid content-start gap-2 text-ui-sm text-ui-muted">
      <p data-test="value">value: {JSON.stringify(period)}</p>
      <div class="flex gap-2">
        <Button size="sm" onclick={() => (period = "Week")}>Set to Week</Button>
        <Button size="sm" onclick={() => (period = null)}>Set to nothing</Button>
        <Button size="sm" onclick={() => (period = "Year")}>Set to Year</Button>
      </div>
      <p data-test="log">{events.join(" · ") || "nothing yet"}</p>
    </div>
  </div>
</Tile>

<Tile
  title="Icons"
  description="An option can have an icon. With iconOnly the label is hidden, stays the name of the segment, and shows as a tooltip for a pointer that rests and for the keyboard."
>
  <div class="flex flex-wrap items-end gap-6">
    <SegmentedControl label="View" options={views} bind:value={view} />
    <SegmentedControl label="Alignment" options={alignments} bind:value={alignment} iconOnly />
    <SegmentedControl
      aria-label="Alignment, small"
      options={alignments}
      bind:value={alignment}
      iconOnly
      size="sm"
    />
  </div>
</Tile>

<Tile
  title="States"
  description="A disabled option is dimmed and skipped by the keys. A read-only control can be gone through and not changed. A disabled one takes no focus and is not submitted."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <SegmentedControl
      label="Plan"
      description="Company is not offered at the moment."
      options={plans}
      bind:value={plan}
    />
    <SegmentedControl label="Read-only" options={periods} value="Week" readonly />
    <SegmentedControl label="Disabled" options={periods} value="Week" disabled />
    <SegmentedControl
      label="Required and invalid"
      options={periods}
      required
      error="Choose a period."
    />
  </div>
</Tile>

<Tile title="Sizes" description="The bar is as tall as a button and a text field of the same size.">
  <div class="grid gap-4">
    {#each sizes as size (size)}
      <div class="flex flex-wrap items-center gap-3" data-test="row-{size}">
        <SegmentedControl aria-label="Period, {size}" options={periods} value="Week" {size} />
        <Button {size}>Button</Button>
        <div class="w-40"><TextInput aria-label="Text, {size}" {size} value="Text" /></div>
      </div>
    {/each}
  </div>
</Tile>

<Tile
  title="Width"
  description="The bar is as wide as its segments. Given a width (class=&quot;w-full&quot;) the segments share it. A message under a narrow bar wraps in the bar's width, and does not change it."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <SegmentedControl label="As wide as its segments" options={periods} bind:value={unit} />
    <SegmentedControl label="Full width" options={periods} bind:value={unit} class="w-full" />
    <SegmentedControl
      label="A label that is longer than the bar under it"
      options={["On", "Off"]}
      value="On"
    />
    <SegmentedControl
      label="Narrow"
      options={["On", "Off"]}
      error="Choose whether the feature is on or off."
    />
  </div>
</Tile>

<Tile
  title="When the segments do not fit"
  description="The bar scrolls in its own box and fades at an edge with more beyond it. It keeps the chosen and the focused segment in view, and never wraps."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <div class="w-64" data-test="narrow">
      <SegmentedControl label="Month" options={months} bind:value={month} />
    </div>
    <div class="flex items-start gap-2 text-ui-sm text-ui-muted">
      <Button size="sm" onclick={() => (month = "Jan")}>Jan</Button>
      <Button size="sm" onclick={() => (month = "Nov")}>Nov</Button>
      <p>value: {JSON.stringify(month)}</p>
    </div>
  </div>
</Tile>

<Tile
  title="Label placement"
  description="A floating label has no box to float in here, and stands on top."
>
  <div class="grid gap-6 sm:grid-cols-2">
    {#each placements as labelPlacement (labelPlacement)}
      <SegmentedControl
        label="Placement {labelPlacement}"
        options={periods}
        value="Day"
        {labelPlacement}
      />
    {/each}
    <SegmentedControl
      label="Placement floating"
      options={periods}
      value="Day"
      labelPlacement="floating"
    />
  </div>
</Tile>

<Tile
  title="Content of your own"
  description="The option snippet replaces what is in a segment. The segment, its role and its keys stay."
>
  <SegmentedControl label="Status" options={statuses} bind:value={status}>
    {#snippet option({ option, selected })}
      {option.label}
      <Badge tone={selected ? "info" : "neutral"}>{option.count}</Badge>
    {/snippet}
  </SegmentedControl>
</Tile>

<Tile
  title="In a form"
  description="With a name it submits its value as text, and an empty string while nothing is chosen. A reset returns it to the value it started with."
>
  <form class="grid gap-4 sm:grid-cols-2" onsubmit={submit}>
    <SegmentedControl label="Period" name="period" options={periods} value="Week" />
    <SegmentedControl label="Plan" name="plan" options={plans} />
    <div class="flex items-center gap-2 sm:col-span-2">
      <Button type="submit" variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
      <span class="text-ui-sm text-ui-muted" data-test="submitted">{submitted}</span>
    </div>
  </form>
</Tile>

<Tile
  title="Right to left"
  description="The first segment stands on the right, and the arrow that points left goes to the next one."
>
  <div dir="rtl" data-test="rtl">
    <SegmentedControl label="Period" options={periods} value="Day" />
  </div>
</Tile>
