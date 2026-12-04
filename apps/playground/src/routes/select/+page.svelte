<script lang="ts">
  import {
    Badge,
    Button,
    Dialog,
    type LabelPlacement,
    Select,
    type Size,
    TextInput,
    Tile,
  } from "@privaty/ui";
  import Bike from "@lucide/svelte/icons/bike";
  import Globe from "@lucide/svelte/icons/globe";
  import Truck from "@lucide/svelte/icons/truck";
  import Zap from "@lucide/svelte/icons/zap";

  const placements: LabelPlacement[] = ["top", "floating", "start", "end", "hidden"];
  const sizes: Size[] = ["sm", "md", "lg"];

  const fruits = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry", "Grape", "Lemon", "Mango"];
  const deliveries = [
    { value: "standard", label: "Standard", description: "3 to 5 days", icon: Truck },
    { value: "express", label: "Express", description: "Next day", icon: Zap },
    { value: "courier", label: "Courier", description: "Within two hours", icon: Bike },
    { value: "drone", label: "Drone", description: "Not in your area", disabled: true },
  ];
  const regions = [
    { label: "Europe", options: ["Frankfurt", "Stockholm", "Zürich"] },
    {
      label: "North America",
      options: ["Virginia", { value: "Oregon", label: "Oregon", disabled: true }, "Montréal"],
    },
    { label: "Asia", options: ["Singapore", "Tokyo"] },
  ];
  const countries = [
    { value: "at", label: "Austria" },
    { value: "be", label: "Belgium" },
    { value: "br", label: "Brazil" },
    { value: "ca", label: "Canada" },
    { value: "ci", label: "Côte d’Ivoire", keywords: ["Ivory Coast"] },
    { value: "dk", label: "Denmark", keywords: ["Danmark"] },
    { value: "fi", label: "Finland", keywords: ["Suomi"] },
    { value: "fr", label: "France" },
    { value: "de", label: "Germany", keywords: ["Deutschland"] },
    { value: "is", label: "Iceland" },
    { value: "it", label: "Italy" },
    { value: "jp", label: "Japan" },
    { value: "nl", label: "Netherlands", keywords: ["Holland"] },
    { value: "nz", label: "New Zealand" },
    { value: "no", label: "Norway", keywords: ["Norge"] },
    { value: "pl", label: "Poland" },
    { value: "pt", label: "Portugal" },
    { value: "es", label: "Spain", keywords: ["España"] },
    { value: "se", label: "Sweden", keywords: ["Sverige"] },
    { value: "ch", label: "Switzerland" },
    { value: "gb", label: "United Kingdom", keywords: ["Britain", "England"] },
    { value: "us", label: "United States of America", keywords: ["USA"] },
  ];
  const plans = [
    { value: 1, label: "Starter", price: "Free" },
    { value: 2, label: "Team", price: "€12" },
    { value: 3, label: "Company", price: "€40" },
  ];
  const many = Array.from({ length: 500 }, (_, index) => ({
    value: index,
    label: `Option ${String(index + 1).padStart(3, "0")}`,
  }));

  let fruit = $state<string | null>(null);
  let delivery = $state<string | null>("express");
  let region = $state<string | null>(null);
  let country = $state<string | null>("dk");
  let plan = $state<number | null>(2);
  let project = $state<string | null>(null);
  let projects = $state(["Website", "Mobile app", "Billing"]);
  let big = $state<number | null>(249);
  let events = $state<string[]>([]);
  let submitted = $state("");

  // Options that come per query: nothing is filtered here, and what is listed is what was
  // found for the text.
  let customer = $state<string | null>(null);
  let found = $state(countries.slice(0, 6));
  let searching = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  function search(text: string): void {
    clearTimeout(timer);
    searching = true;
    timer = setTimeout(() => {
      const wanted = text.trim().toLowerCase();
      found = countries.filter((entry) => entry.label.toLowerCase().includes(wanted)).slice(0, 6);
      searching = false;
    }, 600);
  }

  function log(line: string): void {
    events = [line, ...events].slice(0, 6);
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    submitted = JSON.stringify([...new FormData(event.currentTarget)]);
  }
</script>

<h1 class="sr-only">Select</h1>

<Tile
  title="One from a list"
  description="The list opens under the box, as wide as the box or wider. Arrow keys move, typing jumps ahead, Enter or Space chooses, Tab chooses and moves on, Escape closes. Backspace clears."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <Select
      label="Fruit"
      options={fruits}
      bind:value={fruit}
      description="Optional, so it can be cleared"
      onvaluechange={(value, { option }) => log(`change ${value} (${option?.label ?? "none"})`)}
      onopenchange={(open, { reason }) => log(`${open ? "open" : "close"}: ${reason}`)}
    />
    <div class="grid content-start gap-2 text-ui-sm text-ui-muted">
      <p>value: {JSON.stringify(fruit)}</p>
      <div class="flex gap-2">
        <Button size="sm" onclick={() => (fruit = "Mango")}>Set to Mango</Button>
        <Button size="sm" onclick={() => (fruit = null)}>Set to nothing</Button>
      </div>
      <ul>
        {#each events as line, index (index)}<li>{line}</li>{/each}
      </ul>
    </div>
  </div>
</Tile>

<Tile
  title="Icons, descriptions and groups"
  description="An option's icon and description are drawn by default. A disabled option is listed, dimmed, and skipped by the keys."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <Select label="Delivery" options={deliveries} bind:value={delivery} required />
    <Select label="Region" icon={Globe} options={regions} bind:value={region} />
  </div>
</Tile>

<Tile
  title="Searchable"
  description="A search field stands above the list and takes the keyboard. Every word has to occur in the label or the keywords, whatever the case or the accents: try 'cote', 'holland' or 'united am'. Escape clears the text first."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <Select label="Country" options={countries} bind:value={country} searchable />
    <Select
      label="Customer"
      description="Fetched per query, after 600 ms"
      options={found}
      bind:value={customer}
      searchable
      filter={false}
      loading={searching}
      onquerychange={search}
    />
  </div>
</Tile>

<Tile
  title="Label placement"
  description="A floating label rests in the value's place while nothing is chosen and the list is closed."
>
  <div class="grid gap-6 sm:grid-cols-2">
    {#each placements as placement (placement)}
      <Select label="Placement {placement}" labelPlacement={placement} options={fruits} />
    {/each}
    <Select label="Floating, chosen" labelPlacement="floating" options={fruits} value="Cherry" />
    <Select
      label="Floating, with an icon"
      labelPlacement="floating"
      icon={Globe}
      options={regions}
    />
  </div>
</Tile>

<Tile title="Sizes" description="The same height as a text input and a button of that size.">
  <div class="grid gap-4">
    {#each sizes as size (size)}
      <div class="flex flex-wrap items-end gap-3">
        <Select label="Size {size}" {size} options={deliveries} value="standard" class="w-56" />
        <TextInput label="Text" {size} value="Text" class="w-40" />
        <Button {size}>Button</Button>
      </div>
    {/each}
  </div>
</Tile>

<Tile
  title="States"
  description="Read-only takes focus and does not open. A required select cannot be cleared. A value that matches no option is kept, and the box shows as empty."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <Select label="Disabled" options={fruits} value="Apple" disabled />
    <Select label="Read-only" options={fruits} value="Banana" readonly />
    <Select label="Required" options={fruits} value="Cherry" required />
    <Select label="Invalid" options={fruits} error="Choose a fruit" required />
    <Select label="No such option" options={fruits} value="Kiwi" />
    <Select label="Nothing to list" options={[]} />
    <Select
      label="A long label"
      class="w-40"
      options={["A choice whose text is much longer than the box it is shown in", "Short"]}
      value="A choice whose text is much longer than the box it is shown in"
    />
  </div>
</Tile>

<Tile
  title="Content of your own"
  description="Snippets replace a row's content and what the box shows. A footer stays under the list: Tab goes into it, and does not choose."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <Select label="Plan" options={plans} bind:value={plan}>
      {#snippet option({ option, selected })}
        <span class="flex items-center justify-between gap-4">
          <span class={selected ? "font-ui-medium" : ""}>{option.label}</span>
          <Badge tone={selected ? "accent" : "neutral"}>{option.price}</Badge>
        </span>
      {/snippet}
      {#snippet selection({ option })}
        <span class="truncate">{option.label}</span>
        <Badge>{option.price}</Badge>
      {/snippet}
    </Select>
    <Select label="Project" options={projects} bind:value={project} searchable>
      {#snippet footer({ close })}
        <Button
          size="sm"
          variant="ghost"
          onclick={() => {
            const name = `Project ${projects.length + 1}`;
            projects = [...projects, name];
            project = name;
            close();
          }}
        >
          Create new
        </Button>
      {/snippet}
      {#snippet empty({ query })}
        Nothing called "{query}"
      {/snippet}
    </Select>
  </div>
</Tile>

<Tile
  title="As a sheet"
  description="On a compact viewport the list opens as a sheet from the bottom edge, with the label as its heading. The first decides by the viewport; the others are always a sheet. A sheet takes focus: the keys work from the list, or from the search field."
>
  <div class="grid gap-6 sm:grid-cols-3">
    <Select label="By the viewport" options={deliveries} bind:value={delivery} />
    <Select label="Always a sheet" options={regions} bind:value={region} presentation="sheet" />
    <Select
      label="A sheet with search"
      options={countries}
      bind:value={country}
      searchable
      presentation="sheet"
    />
  </div>
</Tile>

<Tile
  title="In a form, and in a dialog"
  description="A hidden input submits the value as a string, and an empty string for nothing. Reset returns to the default. In a dialog, Escape closes the list and not the dialog."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <form class="grid gap-3" onsubmit={submit}>
      <Select label="Fruit" name="fruit" options={fruits} value="Banana" />
      <Select label="Plan" name="plan" options={plans} defaultValue={3} />
      <div class="flex gap-2">
        <Button type="submit" variant="primary">Submit</Button>
        <Button type="reset">Reset</Button>
      </div>
      <p class="text-ui-sm text-ui-muted">submitted: {submitted}</p>
    </form>
    <div>
      <Dialog title="A select in a dialog">
        {#snippet trigger({ props })}
          <Button {...props}>Open the dialog</Button>
        {/snippet}
        <div class="grid gap-3">
          <Select label="Country" options={countries} searchable />
          <Select label="Delivery" options={deliveries} />
        </div>
      </Dialog>
    </div>
  </div>
</Tile>

<Tile
  title="Five hundred options"
  description="There is no virtual list in 1.0. Opening, moving with the keys held down and searching should all stay smooth here."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <Select label="Plain" options={many} bind:value={big} />
    <Select label="Searchable" options={many} bind:value={big} searchable />
  </div>
</Tile>
