<!-- Internal. The control for the operand of the condition an editor is writing. Which one it
     is follows the operator's shape and the field: see `controlOf`. -->
<script lang="ts">
  import {
    DatePicker,
    formatNumber,
    MultiSelect,
    NumberInput,
    SegmentedControl,
    Select,
    TagsInput,
    TextInput,
  } from "@privaty/ui";
  import { numberIn, type Scalar } from "./controls.js";
  import type { Draft } from "./draft.svelte.js";
  import { valueText, type Wording } from "./text.js";

  interface Props {
    draft: Draft;
    /** The id of the control, by which the editor gives it the focus. */
    id: string;
    label: string;
    wording: Wording;
  }

  const { draft, id, label, wording }: Props = $props();

  const error = $derived(draft.message ?? undefined);
  const text = $derived(typeof draft.value === "string" ? draft.value : "");
  const list = $derived(typeof draft.value === "object" && draft.value !== null ? draft.value : []);
  const allowed = $derived(draft.facts?.allowedValues ?? []);
  // A chooser knows an allowed value by its place in the list: its own values are text and
  // numbers, and an allowed value may be a boolean.
  const choices = $derived(
    allowed.map((value, index) => ({
      value: index,
      label: valueText(wording, draft.field, value),
    })),
  );
  const both = $derived(
    [true, false].map((value) => ({
      value: String(value),
      label: valueText(wording, draft.field, value),
    })),
  );
  const numeric = $derived(draft.facts?.kind === "number");
  // Where the locale writes a comma in a number, a comma ends no tag of a number field.
  const separators = $derived(
    numeric && formatNumber(0.5, { locale: wording.locale }).includes(",") ? [";"] : undefined,
  );

  function placeOf(value: Scalar | null | readonly Scalar[]): number | null {
    const place = typeof value === "object" ? -1 : allowed.indexOf(value);
    return place === -1 ? null : place;
  }

  function at(places: readonly number[]): Scalar[] {
    return places.map((place) => allowed.at(place)).filter((value) => value !== undefined);
  }

  // What is no number is refused as it is entered, and stays in the input.
  function numbersOnly(tag: string): string | null {
    const trimmed = tag.trim();
    return numberIn(trimmed, wording.locale) === null ? null : trimmed;
  }
</script>

{#if draft.control === "text"}
  <TextInput
    {id}
    {label}
    {error}
    value={text}
    onvaluechange={(value) => {
      draft.write(value);
    }}
  />
{:else if draft.control === "number"}
  <NumberInput
    {id}
    {label}
    {error}
    value={typeof draft.value === "number" ? draft.value : null}
    onvaluechange={(value) => {
      draft.write(value);
    }}
    onvaluecommit={(value) => {
      draft.write(value);
    }}
  />
{:else if draft.control === "boolean"}
  <SegmentedControl
    {id}
    {label}
    {error}
    options={both}
    value={typeof draft.value === "boolean" ? String(draft.value) : null}
    onvaluechange={(value) => {
      draft.write(value === "true");
    }}
  />
{:else if draft.control === "date"}
  <!-- The segments submit the form they belong to on Enter, before a handler of the bar's can
       say otherwise. They belong to none. -->
  <DatePicker
    {id}
    {label}
    {error}
    form=""
    clearable={false}
    value={typeof draft.value === "string" ? draft.value : null}
    onvaluechange={(value) => {
      draft.write(value);
    }}
  />
{:else if draft.control === "choice"}
  <Select
    {id}
    {label}
    {error}
    options={choices}
    clearable={false}
    value={placeOf(draft.value)}
    onvaluechange={(place) => {
      draft.write(place === null ? null : (allowed.at(place) ?? null));
    }}
  />
{:else if draft.control === "choices"}
  <MultiSelect
    {id}
    {label}
    {error}
    options={choices}
    value={list.map((value) => allowed.indexOf(value)).filter((place) => place !== -1)}
    onvaluechange={(places) => {
      draft.write(at(places));
    }}
  />
{:else if draft.control === "tags"}
  <TagsInput
    {id}
    {label}
    {error}
    {separators}
    normalize={numeric ? numbersOnly : undefined}
    value={list.map(String)}
    onvaluechange={(tags) => {
      draft.write(tags);
    }}
  />
{/if}
