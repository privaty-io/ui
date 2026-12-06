<!-- Every control that draws something for editing, with a value, locked for the moment. -->
<script lang="ts">
  import Checkbox from "../checkbox/checkbox.svelte";
  import Combobox from "../combobox/combobox.svelte";
  import DateInput from "../date-input/date-input.svelte";
  import DatePicker from "../date-picker/date-picker.svelte";
  import Fieldset from "../fieldset/fieldset.svelte";
  import MultiSelect from "../multi-select/multi-select.svelte";
  import NumberInput from "../number-input/number-input.svelte";
  import SearchInput from "../search-input/search-input.svelte";
  import Select from "../select/select.svelte";
  import TagsInput from "../tags-input/tags-input.svelte";
  import TextInput from "../text-input/text-input.svelte";
  import TimePicker from "../time-picker/time-picker.svelte";
  import type { BusyPage, Held } from "./busy.fixture.js";

  let { lock = "busy" }: BusyPage = $props();

  const options = ["One", "Two"];
  const held = $state({
    text: "Ada",
    search: "Ada",
    number: 3 as number | null,
    select: "One" as string | null,
    multi: ["One"],
    combo: "One" as string | null,
    tags: ["one", "two"],
    date: "2026-05-12" as string | null,
    picked: "2026-05-12" as string | null,
    time: "10:30" as string | null,
    checked: true,
    inside: "Ada",
  });

  export function read(): Held {
    return $state.snapshot(held);
  }
</script>

<div data-test="busy" class="grid max-w-md gap-3 p-4">
  <TextInput label="Text" required clearable readonly={lock} bind:value={held.text} />
  <SearchInput label="Search" readonly={lock} bind:value={held.search} />
  <NumberInput label="Number" readonly={lock} bind:value={held.number} />
  <Select label="Select" {options} clearable readonly={lock} bind:value={held.select} />
  <MultiSelect label="Multi" {options} readonly={lock} bind:value={held.multi} />
  <Combobox label="Combo" {options} clearable readonly={lock} bind:value={held.combo} />
  <TagsInput label="Tags" readonly={lock} bind:value={held.tags} />
  <DateInput label="Date" clearable readonly={lock} bind:value={held.date} />
  <DatePicker label="Picked" clearable readonly={lock} bind:value={held.picked} />
  <TimePicker label="Time" clearable readonly={lock} bind:value={held.time} />
  <Checkbox label="Checked" readonly={lock} bind:checked={held.checked} />
  <Fieldset label="Group" readonly={lock}>
    <TextInput label="Inside" required clearable bind:value={held.inside} />
  </Fieldset>
</div>
