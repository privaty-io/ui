<!-- One of every control that is a box, in each density and at each size, for the test that
     holds them all to one height. -->
<script lang="ts">
  import Plus from "@lucide/svelte/icons/plus";
  import Button from "../button/button.svelte";
  import Combobox from "../combobox/combobox.svelte";
  import DateInput from "../date-input/date-input.svelte";
  import DatePicker from "../date-picker/date-picker.svelte";
  import DateRangePicker from "../date-range-picker/date-range-picker.svelte";
  import IconButton from "../icon-button/icon-button.svelte";
  import MonthPicker from "../month-picker/month-picker.svelte";
  import MultiSelect from "../multi-select/multi-select.svelte";
  import NumberInput from "../number-input/number-input.svelte";
  import Pagination from "../pagination/pagination.svelte";
  import PasswordInput from "../password-input/password-input.svelte";
  import SearchInput from "../search-input/search-input.svelte";
  import SegmentedControl from "../segmented-control/segmented-control.svelte";
  import Select from "../select/select.svelte";
  import TagsInput from "../tags-input/tags-input.svelte";
  import TextInput from "../text-input/text-input.svelte";
  import TimeInput from "../time-input/time-input.svelte";
  import TimePicker from "../time-picker/time-picker.svelte";
  import ToggleButton from "../toggle-button/toggle-button.svelte";
  import type { Size } from "../types.js";
  import WeekPicker from "../week-picker/week-picker.svelte";

  const options = ["One", "Two"];
  const today = "2026-05-20";
</script>

{#snippet row(size: Size | undefined)}
  <Button {size}>Save</Button>
  <IconButton icon={Plus} label="Add" {size} />
  <ToggleButton {size}>Bold</ToggleButton>
  <TextInput label="Text" {size} />
  <PasswordInput label="Password" {size} />
  <SearchInput label="Search" {size} />
  <NumberInput label="Number" {size} />
  <Select label="Select" {options} {size} />
  <MultiSelect label="Several" {options} {size} />
  <Combobox label="Combobox" {options} {size} />
  <TagsInput label="Tags" {size} />
  <DateInput label="Date" {size} />
  <TimeInput label="Time" {size} />
  <DatePicker label="Day" {today} {size} />
  <DateRangePicker label="Days" {today} {size} />
  <MonthPicker label="Month" {today} {size} />
  <WeekPicker label="Week" {today} {size} />
  <TimePicker label="Hour" {size} />
  <SegmentedControl label="Segments" {options} value="One" {size} />
  <Pagination pageCount={3} {size} />
{/snippet}

<!-- A list to open, for the height of its rows. -->
{#snippet rows(size: Size | undefined)}
  <Select label="Rows" {options} presentation="popover" {size} />
{/snippet}

{#snippet probe(name: string, height: string)}
  <div data-probe={name} style:height></div>
{/snippet}

{@render probe("sm", "var(--ui-control-height-sm)")}
{@render probe("md", "var(--ui-control-height-md)")}
{@render probe("lg", "var(--ui-control-height-lg)")}
{@render probe("row-sm", "var(--ui-item-height-sm)")}
{@render probe("row-md", "var(--ui-item-height-md)")}
{@render probe("row-lg", "var(--ui-item-height-lg)")}
<div style:--ui-duration-fast="0s" style:--ui-duration-normal="0s" style:--ui-duration-slow="0s">
  <div data-rows="comfortable" data-ui-density="comfortable">{@render rows(undefined)}</div>
  <div data-rows="compact" data-ui-density="compact">{@render rows(undefined)}</div>
  <div data-rows="compact-lg" data-ui-density="compact">{@render rows("lg")}</div>
</div>
<div data-case="comfortable" data-ui-density="comfortable">{@render row(undefined)}</div>
<div data-case="compact" data-ui-density="compact">
  {@render row(undefined)}
  <div data-case="back" data-ui-density="comfortable">{@render row(undefined)}</div>
</div>
{#each ["sm", "md", "lg"] as const as size (size)}
  <div data-case="comfortable-{size}" data-ui-density="comfortable">{@render row(size)}</div>
  <div data-case="compact-{size}" data-ui-density="compact">{@render row(size)}</div>
{/each}
