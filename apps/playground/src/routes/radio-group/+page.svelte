<script lang="ts">
  import { Badge, Button, type LabelPlacement, RadioGroup, type Size, Tile } from "@privaty/ui";
  import Bike from "@lucide/svelte/icons/bike";
  import Truck from "@lucide/svelte/icons/truck";
  import Zap from "@lucide/svelte/icons/zap";

  const placements: LabelPlacement[] = ["top", "start", "end", "hidden"];
  const sizes: Size[] = ["sm", "md", "lg"];

  const deliveries = [
    { value: "standard", label: "Standard", description: "3 to 5 days", icon: Truck },
    { value: "express", label: "Express", description: "Next day", icon: Zap },
    { value: "courier", label: "Courier", description: "Within two hours", icon: Bike },
  ];
  const plans = [
    { value: 1, label: "Starter", price: "Free" },
    { value: 2, label: "Team", price: "€12" },
    { value: 3, label: "Company", price: "€40" },
  ];
  const regions = [
    { label: "Europe", options: ["Frankfurt", "Stockholm"] },
    {
      label: "North America",
      options: ["Virginia", { value: "Oregon", label: "Oregon", disabled: true }],
    },
  ];

  let delivery = $state<string | null>(null);
  let shirt = $state<string | null>("M");
  let plan = $state<number | null>(2);
  let region = $state<string | null>("Stockholm");
  let events = $state<string[]>([]);
  let submitted = $state("");

  function log(line: string): void {
    events = [line, ...events].slice(0, 5);
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    submitted = JSON.stringify([...new FormData(event.currentTarget)]);
  }
</script>

<h1 class="sr-only">RadioGroup</h1>

<Tile
  title="Exactly one"
  description="The group is one tab stop. The arrow keys move to the next option and choose it, and wrap at the ends. Nothing is chosen until the user chooses."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <RadioGroup
      label="Delivery"
      options={deliveries}
      bind:value={delivery}
      onvaluechange={(value) => log(`change ${value}`)}
      onvaluecommit={(value) => log(`commit ${value}`)}
    />
    <div class="grid content-start gap-2 text-ui-sm text-ui-muted">
      <p>value: {JSON.stringify(delivery)}</p>
      <div class="flex gap-2">
        <Button size="sm" onclick={() => (delivery = "express")}>Set to express</Button>
        <Button size="sm" onclick={() => (delivery = null)}>Set to nothing</Button>
      </div>
      <ul>
        {#each events as line, index (index)}<li>{line}</li>{/each}
      </ul>
    </div>
  </div>
</Tile>

<Tile title="In a row" description="A horizontal group wraps. All four arrow keys work in both.">
  <RadioGroup
    label="Size"
    options={["XS", "S", "M", "L", "XL"]}
    bind:value={shirt}
    orientation="horizontal"
  />
</Tile>

<Tile
  title="Groups, and an option that is disabled"
  description="The arrow keys skip a disabled option. It can still be the value, when the value is set from code."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <RadioGroup label="Region" options={regions} bind:value={region} />
    <div class="grid content-start gap-2 text-ui-sm text-ui-muted">
      <p>value: {JSON.stringify(region)}</p>
      <div>
        <Button size="sm" onclick={() => (region = "Oregon")}>Set to Oregon</Button>
      </div>
    </div>
  </div>
</Tile>

<Tile
  title="Content of your own"
  description="The option snippet replaces what stands beside the radio. With numeric values the value is a number."
>
  <RadioGroup label="Plan" options={plans} bind:value={plan}>
    {#snippet option({ option, selected })}
      <span class="flex items-center gap-2">
        <span class={selected ? "font-ui-medium" : ""}>{option.label}</span>
        <Badge tone={selected ? "accent" : "neutral"}>{option.price}</Badge>
      </span>
    {/snippet}
  </RadioGroup>
</Tile>

<Tile
  title="Label placement"
  description="The label names the group. Floating has no box to float in and renders as top."
>
  <div class="grid gap-6 sm:grid-cols-2">
    {#each placements as placement (placement)}
      <RadioGroup
        label="Placement {placement}"
        labelPlacement={placement}
        options={["One", "Two"]}
        value="One"
        description="A description of the group"
      />
    {/each}
  </div>
</Tile>

<Tile
  title="States"
  description="In a read-only group the arrow keys move focus and choose nothing. The error is shown once, under the group."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <RadioGroup label="Disabled" options={["One", "Two"]} value="One" disabled />
    <RadioGroup label="Read-only" options={["One", "Two", "Three"]} value="Two" readonly />
    <RadioGroup
      label="Required"
      options={["One", "Two"]}
      required
      error="Choose one"
      description="Exactly one of them"
    />
    <RadioGroup label="A value with no option" options={["One", "Two"]} value="Three" />
  </div>
</Tile>

<Tile title="Sizes" description="The radio and the text follow the size.">
  <div class="grid gap-6 sm:grid-cols-3">
    {#each sizes as size (size)}
      <RadioGroup label="Size {size}" {size} options={["One", "Two"]} value="One" />
    {/each}
  </div>
</Tile>

<Tile
  title="In a form"
  description="With a name, a hidden input submits the value, and an empty string while nothing is chosen. Reset returns to the default."
>
  <form class="grid gap-3 sm:max-w-sm" onsubmit={submit}>
    <RadioGroup label="Delivery" name="delivery" options={deliveries} value="express" />
    <RadioGroup label="Gift wrap" name="wrap" options={["None", "Paper", "Box"]} />
    <div class="flex gap-2">
      <Button type="submit" variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
    <p class="text-ui-sm text-ui-muted">Submitted: {submitted || "nothing yet"}</p>
  </form>
</Tile>
