<script lang="ts">
  import {
    Button,
    Combobox,
    Dialog,
    type LabelPlacement,
    type Size,
    TextInput,
    Tile,
  } from "@privaty/ui";
  import Globe from "@lucide/svelte/icons/globe";
  import MapPin from "@lucide/svelte/icons/map-pin";
  import Plus from "@lucide/svelte/icons/plus";

  const placements: LabelPlacement[] = ["top", "floating", "start", "end", "hidden"];
  const sizes: Size[] = ["sm", "md", "lg"];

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
  const cities = ["Aarhus", "Amsterdam", "Berlin", "Copenhagen", "Lisbon", "Oslo", "Zürich"];
  const regions = [
    { label: "Europe", options: ["Frankfurt", "Stockholm", "Zürich"] },
    {
      label: "North America",
      options: ["Virginia", { value: "Oregon", label: "Oregon", disabled: true }, "Montréal"],
    },
    { label: "Asia", options: ["Singapore", "Tokyo"] },
  ];
  const many = Array.from({ length: 500 }, (_, index) => ({
    value: index,
    label: `Option ${String(index + 1).padStart(3, "0")}`,
  }));

  let country = $state<string | null>("dk");
  let text = $state("");
  let city = $state<string | null>(null);
  let region = $state<string | null>(null);
  let tag = $state<string | null>(null);
  let tags = $state(["Bug", "Feature", "Question"]);
  let big = $state<number | null>(null);
  let inDialog = $state<string | null>(null);
  let events = $state<string[]>([]);
  let submitted = $state("");

  // Options that come per query: nothing is filtered here, and what is listed is what was
  // found for the text.
  let product = $state<string | null>(null);
  let found = $state(countries.slice(0, 6));
  let searching = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  function search(wanted: string): void {
    clearTimeout(timer);
    searching = true;
    timer = setTimeout(() => {
      const lower = wanted.trim().toLowerCase();
      found = countries.filter((entry) => entry.label.toLowerCase().includes(lower)).slice(0, 6);
      searching = false;
    }, 600);
  }

  function log(line: string): void {
    events = [line, ...events].slice(0, 7);
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    submitted = JSON.stringify([...new FormData(event.currentTarget)]);
  }
</script>

<h1 class="sr-only">Combobox</h1>

<Tile
  title="Type to pick"
  description="Typing narrows the list and the best match is ready for Enter. The value only changes when something is chosen: text that names no option gives way to the value again when the field is left. Try 'den', 'holland', or type 'belgium' and tab on."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <Combobox
      label="Country"
      options={countries}
      bind:value={country}
      bind:query={text}
      description="The value is the country's code"
      onvaluechange={(value, { option }) => log(`value ${value} (${option?.label ?? "none"})`)}
      onquerychange={(query, { reason }) => log(`text "${query}": ${reason}`)}
      onopenchange={(open, { reason }) => log(`${open ? "open" : "close"}: ${reason}`)}
    />
    <div class="grid content-start gap-2 text-ui-sm text-ui-muted">
      <p>value: {JSON.stringify(country)} · text: {JSON.stringify(text)}</p>
      <div class="flex gap-2">
        <Button size="sm" onclick={() => (country = "jp")}>Set to Japan</Button>
        <Button size="sm" onclick={() => (country = null)}>Set to nothing</Button>
      </div>
      <ul>
        {#each events as line, index (index)}<li>{line}</li>{/each}
      </ul>
    </div>
  </div>
</Tile>

<Tile
  title="Free text"
  description="Suggestions for a text field: what was typed is the value when it matches nothing. No row is active until an arrow key goes to one, so Enter takes the text as it stands, and the list goes away when it has nothing to suggest."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <Combobox label="City" icon={MapPin} options={cities} bind:value={city} freeText />
    <p class="text-ui-sm text-ui-muted">value: {JSON.stringify(city)}</p>
  </div>
</Tile>

<Tile
  title="Groups, and options that come per query"
  description="A disabled option is listed, dimmed, and skipped by the keys. On the right nothing is filtered here: each change of the text asks for options, and the list shows a loading row until they arrive."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <Combobox label="Region" icon={Globe} options={regions} bind:value={region} required />
    <Combobox
      label="Product"
      options={found}
      bind:value={product}
      filter={false}
      loading={searching}
      onquerychange={(query, { reason }) => {
        if (reason === "input") search(query);
      }}
    />
  </div>
</Tile>

<Tile
  title="A footer"
  description="An area under the list for what the list does not have. Tab goes from the field into it, and the text is not settled while focus is there."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <Combobox label="Label" options={tags} bind:value={tag}>
      {#snippet footer({ query, close })}
        <Button
          variant="ghost"
          size="sm"
          icon={Plus}
          disabled={query.trim() === "" || tags.includes(query.trim())}
          onclick={() => {
            const made = query.trim();
            tags = [...tags, made];
            tag = made;
            close();
          }}
        >
          Create "{query.trim()}"
        </Button>
      {/snippet}
    </Combobox>
    <p class="text-ui-sm text-ui-muted">value: {JSON.stringify(tag)}</p>
  </div>
</Tile>

<Tile title="Label placement" description="A floating label rests in the box while it is empty.">
  <div class="grid gap-6 sm:grid-cols-2">
    {#each placements as placement (placement)}
      <Combobox
        label="Country, {placement}"
        labelPlacement={placement}
        options={countries}
        placeholder="Type a country"
      />
    {/each}
  </div>
</Tile>

<Tile title="Sizes" description="The same height as a text input and a select of that size.">
  <div class="grid gap-6 sm:grid-cols-3">
    {#each sizes as size (size)}
      <div class="grid gap-3">
        <Combobox label="Country, {size}" {size} options={countries} value="fi" />
        <TextInput label="Text input, {size}" {size} value="Finland" />
      </div>
    {/each}
  </div>
</Tile>

<Tile
  title="States"
  description="Read-only can be focused and its text selected, and opens nothing. Disabled cannot be focused. A required field cannot be emptied."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <Combobox label="Read-only" options={countries} value="se" readonly />
    <Combobox label="Disabled" options={countries} value="se" disabled />
    <Combobox label="Invalid" options={countries} error="Choose a country we deliver to" />
    <Combobox label="Required" options={countries} value="no" required />
    <Combobox label="No options" options={[]} />
    <Combobox label="Five hundred" options={many} bind:value={big} />
  </div>
</Tile>

<Tile
  title="As a sheet"
  description="On a compact viewport the list is a sheet with a field of its own, so the keyboard never covers the suggestions. This one is a sheet at any width."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <Combobox label="Country" options={countries} presentation="sheet" />
    <Combobox label="City" options={cities} presentation="sheet" freeText />
  </div>
</Tile>

<Tile
  title="In a form, and in a dialog"
  description="The form gets the value, never text that was not settled. Enter in the field settles it first. Escape with the list closed is the dialog's."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <form class="grid gap-4" onsubmit={submit}>
      <Combobox label="Country" name="country" options={countries} value="dk" />
      <Combobox label="City" name="city" options={cities} freeText />
      <div class="flex gap-2">
        <Button type="submit">Submit</Button>
        <Button type="reset" variant="secondary">Reset</Button>
      </div>
      <output class="text-ui-sm text-ui-muted">{submitted}</output>
    </form>
    <div>
      <Dialog title="Deliver to">
        {#snippet trigger({ props })}<Button {...props}>Open a dialog</Button>{/snippet}
        <Combobox label="Country" options={countries} bind:value={inDialog} />
      </Dialog>
    </div>
  </div>
</Tile>
