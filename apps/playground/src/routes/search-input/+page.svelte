<script lang="ts">
  import { Button, Kbd, SearchInput, type Size, Tile } from "@privaty/ui";
  import Filter from "@lucide/svelte/icons/funnel";

  const sizes: Size[] = ["sm", "md", "lg"];
  const suppliers = ["Aarhus Trading", "Baltic Timber", "Copenhagen Freight", "Nordic Steel"];

  let filter = $state("");
  let query = $state("");
  let searching = $state(false);
  let found = $state<string>();
  let events = $state<string[]>([]);
  let submitted = $state("");

  const matches = $derived(
    suppliers.filter((supplier) => supplier.toLowerCase().includes(filter.toLowerCase())),
  );

  function log(line: string): void {
    events = [line, ...events].slice(0, 6);
  }

  function search(text: string): void {
    log(`commit "${text}"`);
    if (text === "") {
      found = undefined;
      return;
    }
    searching = true;
    setTimeout(() => {
      searching = false;
      found = `3 orders match "${text}"`;
    }, 1200);
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    submitted = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)));
  }
</script>

<h1 class="sr-only">SearchInput</h1>

<Tile
  title="Filter as you type"
  description="onvaluechange fires on every edit. Most search fields hide their label and rely on the icon and the placeholder."
>
  <div class="grid gap-3 sm:max-w-sm">
    <SearchInput
      label="Filter suppliers"
      labelPlacement="hidden"
      placeholder="Filter suppliers"
      bind:value={filter}
    />
    <ul class="text-ui-sm text-ui-muted">
      {#each matches as supplier (supplier)}
        <li>{supplier}</li>
      {:else}
        <li>No supplier matches</li>
      {/each}
    </ul>
  </div>
</Tile>

<Tile
  title="Search on Enter"
  description="onvaluecommit fires on Enter, changed or not, and when the text is cleared with the button or Escape. Never on blur. While results load, a spinner takes the icon's place and the field stays usable."
>
  <div class="grid gap-3 sm:max-w-sm">
    <SearchInput
      label="Search orders"
      bind:value={query}
      loading={searching}
      onvaluechange={(text, { reason }) => log(`change "${text}" (${reason})`)}
      onvaluecommit={search}
    />
    <p class="text-ui-sm text-ui-muted">{found ?? "Nothing searched yet"}</p>
    <ol class="text-ui-xs text-ui-muted">
      {#each events as line, index (index)}
        <li>{line}</li>
      {/each}
    </ol>
  </div>
</Tile>

<Tile
  title="Icon, leading and trailing"
  description="icon replaces the search icon, leading replaces it with anything, and trailing sits before the clear button."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <SearchInput label="Filter" icon={Filter} placeholder="Another icon" />
    <SearchInput label="In orders" value="timber">
      {#snippet leading()}orders:{/snippet}
    </SearchInput>
    <SearchInput label="Search" labelPlacement="hidden" placeholder="Search">
      {#snippet trailing()}<Kbd>/</Kbd>{/snippet}
    </SearchInput>
    <SearchInput label="Not clearable" value="Stays put" clearable={false} />
    <SearchInput label="Loading" value="timber" loading />
    <SearchInput label="Loading, with leading" value="timber" loading>
      {#snippet leading()}orders:{/snippet}
    </SearchInput>
  </div>
</Tile>

<Tile title="Label placement" description="A search field takes every placement, like any field.">
  <div class="grid gap-4 [--ui-field-label-width:7rem] sm:grid-cols-2">
    <SearchInput label="Search" labelPlacement="top" />
    <SearchInput label="Search" labelPlacement="start" />
    <SearchInput label="Search" labelPlacement="end" />
    <SearchInput label="Search" labelPlacement="floating" />
    <SearchInput label="Search" labelPlacement="floating" value="timber" />
    <SearchInput label="Search" labelPlacement="hidden" placeholder="Hidden label" />
  </div>
</Tile>

<Tile title="States" description="Read-only has no clear button, and Escape does not clear it.">
  <div class="grid gap-4 sm:grid-cols-2">
    <SearchInput label="Disabled" value="timber" disabled />
    <SearchInput label="Read-only" value="timber" readonly />
    <SearchInput label="Invalid" value="t" error="Type at least two characters" />
    <SearchInput label="With a description" description="Searches order numbers and names" />
  </div>
</Tile>

<Tile title="Sizes" description="The same height as a text input and a button of that size.">
  <div class="grid gap-3">
    {#each sizes as size (size)}
      <div class="flex items-end gap-2">
        <SearchInput
          label="Size {size}"
          labelPlacement="hidden"
          placeholder="Size {size}"
          {size}
          class="flex-1"
        />
        <Button {size}>Search</Button>
      </div>
    {/each}
  </div>
</Tile>

<Tile
  title="In a form"
  description="Enter commits and then submits the form, as a native input does."
>
  <form class="grid gap-3 sm:max-w-sm" onsubmit={submit}>
    <SearchInput label="Search" name="q" defaultValue="" />
    <div class="flex gap-2">
      <Button type="submit" variant="primary">Search</Button>
      <Button type="reset">Reset</Button>
    </div>
    <p class="text-ui-sm text-ui-muted">Submitted: {submitted || "nothing yet"}</p>
  </form>
</Tile>
