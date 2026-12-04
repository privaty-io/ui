<script lang="ts">
  import {
    Button,
    type LabelPlacement,
    MultiSelect,
    Select,
    type Size,
    TextInput,
    Tile,
  } from "@privaty/ui";
  import Bike from "@lucide/svelte/icons/bike";
  import Tags from "@lucide/svelte/icons/tags";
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
  const labelled = [
    { value: "bug", label: "Bug", color: "oklch(63% 0.2 25)" },
    { value: "feature", label: "Feature", color: "oklch(65% 0.15 250)" },
    { value: "docs", label: "Documentation", color: "oklch(70% 0.14 150)" },
    { value: "question", label: "Question", color: "oklch(75% 0.14 85)" },
  ];
  const many = Array.from({ length: 500 }, (_, index) => ({
    value: index,
    label: `Option ${String(index + 1).padStart(3, "0")}`,
  }));

  let chosen = $state<string[]>(["Banana"]);
  let delivery = $state<string[]>(["express", "courier"]);
  let region = $state<string[]>([]);
  let country = $state<string[]>(["dk", "se", "no", "fi", "is"]);
  let kinds = $state<string[]>(["bug", "docs"]);
  let team = $state<string[]>([]);
  let big = $state<number[]>([3, 249, 499]);
  let width = $state(20);
  let events = $state<string[]>([]);
  let submitted = $state("");

  function log(line: string): void {
    events = [line, ...events].slice(0, 6);
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    submitted = JSON.stringify([...new FormData(event.currentTarget)]);
  }
</script>

<h1 class="sr-only">MultiSelect</h1>

<Tile
  title="Several from a list"
  description="Each choice is a tag in the box. The list stays open: Enter or Space chooses and gives up, Tab and Escape only close. On the closed box, Backspace takes the last tag away."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <MultiSelect
      label="Fruit"
      options={fruits}
      bind:value={chosen}
      description="In the order they were chosen"
      onvaluechange={(value, { option, action }) =>
        log(`${action} ${option?.label ?? "all"}: ${JSON.stringify(value)}`)}
      onopenchange={(open, { reason }) => log(`${open ? "open" : "close"}: ${reason}`)}
    />
    <div class="grid content-start gap-2 text-ui-sm text-ui-muted">
      <p>value: {JSON.stringify(chosen)}</p>
      <div class="flex gap-2">
        <Button size="sm" onclick={() => (chosen = ["Mango", "Apple"])}>Set to two</Button>
        <Button size="sm" onclick={() => (chosen = [])}>Set to none</Button>
      </div>
      <ul>
        {#each events as line, index (index)}<li>{line}</li>{/each}
      </ul>
    </div>
  </div>
</Tile>

<Tile
  title="One line"
  description="The box keeps its height. Tags that do not fit are counted at the end, and one tag is always shown, cut off where it is too wide. Narrow the box to see it."
>
  <div class="grid gap-4">
    <label class="flex items-center gap-3 text-ui-sm text-ui-muted">
      Width
      <input type="range" min="8" max="40" bind:value={width} />
      {width}rem
    </label>
    <div style:width="{width}rem" class="max-w-full">
      <MultiSelect label="Countries" options={countries} bind:value={country} searchable />
    </div>
    <div class="flex flex-wrap items-end gap-4">
      <MultiSelect
        label="A long one"
        options={["A choice with a very long label that does not fit", "Short"]}
        value={["A choice with a very long label that does not fit", "Short"]}
        class="w-56"
      />
      <MultiSelect label="Five hundred" options={many} bind:value={big} searchable class="w-72" />
    </div>
  </div>
</Tile>

<Tile
  title="Icons, descriptions and groups"
  description="Every row has a box that says whether it is chosen. A disabled option is listed, dimmed, and skipped by the keys."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <MultiSelect label="Delivery" options={deliveries} bind:value={delivery} required />
    <MultiSelect label="Region" icon={Tags} options={regions} bind:value={region} />
  </div>
</Tile>

<Tile
  title="Label placement"
  description="A floating label rests in the box while nothing is chosen, and floats while there is a tag, while the box has focus and while the list is open."
>
  <div class="grid gap-6 sm:grid-cols-2">
    {#each placements as placement (placement)}
      <MultiSelect label="Placement {placement}" labelPlacement={placement} options={fruits} />
    {/each}
    <MultiSelect
      label="Floating, chosen"
      labelPlacement="floating"
      options={fruits}
      value={["Cherry", "Lemon"]}
    />
    <MultiSelect
      label="Floating, with an icon"
      labelPlacement="floating"
      icon={Tags}
      options={fruits}
    />
  </div>
</Tile>

<Tile
  title="Sizes"
  description="The same height as a select and a text input of that size, with no tag, one or many."
>
  <div class="grid gap-4">
    {#each sizes as size (size)}
      <div class="flex flex-wrap items-end gap-3">
        <MultiSelect label="Size {size}" {size} options={fruits} class="w-40" />
        <MultiSelect
          label="Chosen"
          {size}
          options={fruits}
          value={["Apple", "Mango", "Lemon", "Grape"]}
          class="w-64"
        />
        <Select label="Select" {size} options={fruits} value="Apple" class="w-40" />
        <TextInput label="Text" {size} value="Text" class="w-32" />
      </div>
    {/each}
  </div>
</Tile>

<Tile
  title="States"
  description="Disabled takes no focus and is not submitted. Read-only takes focus and does not open. Neither has buttons on its tags."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <MultiSelect label="Disabled" options={fruits} value={["Apple", "Banana"]} disabled />
    <MultiSelect label="Read-only" options={fruits} value={["Banana", "Cherry"]} readonly />
    <MultiSelect label="Required" options={fruits} value={["Cherry"]} required />
    <MultiSelect label="Invalid" options={fruits} error="Choose at least one" required />
    <MultiSelect label="No such option" options={fruits} value={["Kiwi", "Apple"]} />
    <MultiSelect label="Not clearable" options={fruits} value={["Apple"]} clearable={false} />
    <MultiSelect label="Nothing to list" options={[]} />
    <MultiSelect
      label="Closes after each choice"
      options={fruits}
      value={["Apple"]}
      closeOnSelect
    />
  </div>
</Tile>

<Tile
  title="Content of your own"
  description="Snippets replace the content of a row and of a tag. A footer stays under the list: Tab goes into it."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <MultiSelect label="Labels" options={labelled} bind:value={kinds}>
      {#snippet tag({ option })}
        <span class="flex items-center gap-1">
          <span class="size-2 rounded-full" style:background={option.color}></span>
          {option.label}
        </span>
      {/snippet}
      {#snippet option({ option })}
        <span class="flex items-center gap-2">
          <span class="size-2.5 rounded-full" style:background={option.color}></span>
          {option.label}
        </span>
      {/snippet}
    </MultiSelect>
    <MultiSelect label="Team" options={fruits} bind:value={team}>
      {#snippet footer({ close })}
        <Button size="sm" variant="ghost" onclick={() => (team = [...fruits])}>Select all</Button>
        <Button size="sm" variant="ghost" onclick={() => (team = [])}>None</Button>
        <Button size="sm" class="ms-auto" onclick={close}>Done</Button>
      {/snippet}
    </MultiSelect>
  </div>
</Tile>

<Tile
  title="As a sheet"
  description="On a compact viewport the list opens as a sheet from the bottom edge, and stays open while options are chosen. The first decides by the viewport; the others are always a sheet."
>
  <div class="grid gap-6 sm:grid-cols-3">
    <MultiSelect label="By the viewport" options={deliveries} bind:value={delivery} />
    <MultiSelect
      label="Always a sheet"
      options={regions}
      bind:value={region}
      presentation="sheet"
    />
    <MultiSelect
      label="A sheet with search"
      options={countries}
      bind:value={country}
      searchable
      presentation="sheet"
    />
  </div>
</Tile>

<Tile
  title="In a form"
  description="One hidden input for each value, all under the one name, and none while nothing is chosen. Reset returns to the default."
>
  <form class="grid gap-4 sm:grid-cols-2" onsubmit={submit}>
    <MultiSelect label="Fruit" name="fruit" options={fruits} value={["Banana", "Mango"]} />
    <MultiSelect label="Country" name="country" options={countries} defaultValue={["dk"]} />
    <div class="flex items-center gap-2 sm:col-span-2">
      <Button type="submit">Submit</Button>
      <Button type="reset" variant="ghost">Reset</Button>
      <output class="text-ui-sm text-ui-muted">{submitted}</output>
    </div>
  </form>
</Tile>
