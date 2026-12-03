<script lang="ts">
  import {
    Badge,
    Button,
    CheckboxGroup,
    type LabelPlacement,
    type Size,
    Tile,
    toOptions,
  } from "@privaty/ui";
  import Bell from "@lucide/svelte/icons/bell";
  import MessageSquare from "@lucide/svelte/icons/message-square";
  import Rocket from "@lucide/svelte/icons/rocket";

  const placements: LabelPlacement[] = ["top", "start", "end", "hidden"];
  const sizes: Size[] = ["sm", "md", "lg"];

  const topics = [
    {
      value: "comments",
      label: "Comments",
      description: "On documents you own",
      icon: MessageSquare,
    },
    { value: "mentions", label: "Mentions", description: "When someone names you", icon: Bell },
    { value: "releases", label: "Releases", description: "About once a month", icon: Rocket },
  ];
  const permissions = [
    { id: 11, name: "Read invoices", area: "Invoices" },
    { id: 12, name: "Send invoices", area: "Invoices" },
    { id: 21, name: "Read orders", area: "Orders" },
    { id: 22, name: "Cancel orders", area: "Orders", locked: true },
  ];
  const plans = [
    { value: "storage", label: "Extra storage", price: "€4" },
    { value: "support", label: "Priority support", price: "€9" },
    { value: "audit", label: "Audit log", price: "€12" },
  ];

  let channels = $state(["Email"]);
  let chosenTopics = $state(["mentions"]);
  let granted = $state([11, 22]);
  let addOns = $state<string[]>([]);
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

<h1 class="sr-only">CheckboxGroup</h1>

<Tile
  title="One list value"
  description="Each box is a tab stop and Space toggles it. The value lists the chosen options in the order of the options, whatever order they were chosen in."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <CheckboxGroup
      label="Notify me by"
      options={["Email", "Text message", "Push"]}
      bind:value={channels}
      onvaluechange={(value, { option, checked }) => log(`${option.label}: ${checked}`)}
    />
    <div class="grid content-start gap-2 text-ui-sm text-ui-muted">
      <p>value: {JSON.stringify(channels)}</p>
      <div>
        <Button size="sm" onclick={() => (channels = ["Push", "Email"])}>Set from outside</Button>
      </div>
      <ul>
        {#each events as line, index (index)}<li>{line}</li>{/each}
      </ul>
    </div>
  </div>
</Tile>

<Tile
  title="Options with more to say"
  description="An option can have a description and an icon. A horizontal group wraps."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <CheckboxGroup label="Notify me about" options={topics} bind:value={chosenTopics} />
    <CheckboxGroup
      label="Days"
      options={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]}
      value={["Mon", "Wed"]}
      orientation="horizontal"
    />
  </div>
</Tile>

<Tile
  title="From records, in groups"
  description="toOptions builds the options from any list of records and keeps the record. With numeric ids the value is a list of numbers. A disabled option that is in the value stays checked and is still submitted."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <CheckboxGroup
      label="Permissions"
      options={toOptions(permissions, {
        value: "id",
        label: "name",
        group: "area",
        disabled: "locked",
      })}
      bind:value={granted}
    />
    <p class="text-ui-sm text-ui-muted">value: {JSON.stringify(granted)}</p>
  </div>
</Tile>

<Tile
  title="Content of your own"
  description="The option snippet replaces what stands beside the box. The item, its input and its box stay."
>
  <CheckboxGroup label="Add-ons" options={plans} bind:value={addOns}>
    {#snippet option({ option, selected })}
      <span class="flex items-center gap-2">
        {option.label}
        <Badge tone={selected ? "accent" : "neutral"}>{option.price}</Badge>
      </span>
    {/snippet}
  </CheckboxGroup>
</Tile>

<Tile
  title="Label placement"
  description="The label names the group. Floating has no box to float in and renders as top."
>
  <div class="grid gap-6 sm:grid-cols-2">
    {#each placements as placement (placement)}
      <CheckboxGroup
        label="Placement {placement}"
        labelPlacement={placement}
        options={["One", "Two"]}
        description="A description of the group"
      />
    {/each}
  </div>
</Tile>

<Tile
  title="States"
  description="A disabled group cannot be reached. A disabled option can, and says that it is disabled. Read-only can be reached and not changed. The error is shown once, under the group."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <CheckboxGroup label="Disabled" options={["One", "Two"]} value={["One"]} disabled />
    <CheckboxGroup
      label="One option disabled"
      options={["One", { value: "Two", label: "Two", disabled: true }, "Three"]}
      value={["Two"]}
    />
    <CheckboxGroup label="Read-only" options={["One", "Two"]} value={["One"]} readonly />
    <CheckboxGroup
      label="Required"
      options={["One", "Two"]}
      required
      error="Choose at least one"
      description="Any number of them"
    />
  </div>
</Tile>

<Tile title="Sizes" description="The boxes are the ones a Checkbox of that size draws.">
  <div class="grid gap-6 sm:grid-cols-3">
    {#each sizes as size (size)}
      <CheckboxGroup label="Size {size}" {size} options={["One", "Two"]} value={["One"]} />
    {/each}
  </div>
</Tile>

<Tile
  title="In a form"
  description="With a name, one hidden input per chosen value submits it. A value that matches no option is kept and submitted too. Reset returns to the default."
>
  <form class="grid gap-3 sm:max-w-sm" onsubmit={submit}>
    <CheckboxGroup
      label="Topics"
      name="topics"
      options={["Comments", { value: "Mentions", label: "Mentions", disabled: true }, "Releases"]}
      value={["Mentions", "Archived"]}
    />
    <div class="flex gap-2">
      <Button type="submit" variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
    <p class="text-ui-sm text-ui-muted">Submitted: {submitted || "nothing yet"}</p>
  </form>
</Tile>
