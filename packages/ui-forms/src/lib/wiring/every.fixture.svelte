<!-- Every form control of core, wired as a page writes it: by spread, with the types as they
     are. Nothing here is cast, so the type check is what says that the props of each method
     fit each control it is for. A new form control of core is added here. -->
<script lang="ts">
  import {
    Calendar,
    Checkbox,
    CheckboxGroup,
    Combobox,
    DateInput,
    DatePicker,
    DateRangePicker,
    MonthPicker,
    MultiSelect,
    NumberInput,
    PasswordInput,
    RadioGroup,
    SearchInput,
    SegmentedControl,
    Select,
    Switch,
    TagsInput,
    Textarea,
    TextInput,
    TimeInput,
    TimePicker,
    WeekPicker,
  } from "@privaty/ui";
  import { coreOf } from "../controller/internals.js";
  import { formAttributes } from "../controller/mounting.js";
  import { connecting, type EveryPage } from "./sheet.fixture.js";

  let { form }: EveryPage = $props();

  // svelte-ignore state_referenced_locally
  const attributes = formAttributes(
    coreOf(form),
    connecting(() => ({})),
  );
  const words = ["One", "Two", "Three"];
  const numbers = [
    { value: 1, label: "One" },
    { value: 2, label: "Two" },
  ];
</script>

<form {...attributes}>
  <TextInput label="TextInput" {...form.field("text")} />
  <Textarea label="Textarea" {...form.field("text")} />
  <PasswordInput label="PasswordInput" {...form.field("text")} />
  <SearchInput label="SearchInput" {...form.field("text")} />
  <NumberInput label="NumberInput" {...form.number("count")} />
  <TagsInput label="TagsInput" {...form.list("picked")} />

  <Checkbox label="Checkbox" {...form.checked("agreed")} />
  <Switch label="Switch" {...form.checked("agreed")} />

  <RadioGroup label="RadioGroup" options={words} {...form.field("text")} />
  <RadioGroup label="RadioGroup of numbers" options={numbers} {...form.number("count")} />
  <SegmentedControl label="SegmentedControl" options={words} {...form.field("text")} />
  <SegmentedControl
    label="SegmentedControl of numbers"
    options={numbers}
    {...form.number("count")}
  />
  <Select label="Select" options={words} {...form.field("text")} />
  <Select label="Select of numbers" options={numbers} {...form.number("count")} />
  <Combobox label="Combobox" options={words} {...form.field("text")} />
  <Combobox label="Combobox of numbers" options={numbers} {...form.number("count")} />
  <CheckboxGroup label="CheckboxGroup" options={words} {...form.list("picked")} />
  <CheckboxGroup
    label="CheckboxGroup of numbers"
    options={numbers}
    {...form.list("ids", { of: "number" })}
  />
  <MultiSelect label="MultiSelect" options={words} {...form.list("picked")} />
  <MultiSelect
    label="MultiSelect of numbers"
    options={numbers}
    {...form.list("ids", { of: "number" })}
  />

  <DateInput label="DateInput" {...form.field("from")} />
  <DatePicker label="DatePicker" {...form.field("from")} />
  <MonthPicker label="MonthPicker" {...form.field("from")} />
  <WeekPicker label="WeekPicker" {...form.field("from")} />
  <TimeInput label="TimeInput" {...form.field("to")} />
  <TimePicker label="TimePicker" {...form.field("to")} />
  <Calendar label="Calendar" {...form.field("from")} />
  <Calendar label="Calendar of a range" mode="range" {...form.range("from", "to")} />
  <DateRangePicker label="DateRangePicker" {...form.range("from", "to")} />
  <button type="submit">Save</button>
</form>
