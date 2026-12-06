<script lang="ts">
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import { watchLeaving } from "../field/leaving.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { dateAdapter } from "../segments/date-adapter.js";
  import SegmentGroup from "../segments/segment-group.svelte";
  import SegmentedBox from "../segments/segmented-box.svelte";
  import { SegmentedEntry } from "../segments/segmented-entry.svelte.js";
  import { dateInputRecipe, fieldRecipe } from "../theme/recipes.js";
  import type { DateInputProps } from "./types.js";

  let {
    value = $bindable(),
    defaultValue,
    min,
    max,
    isDateDisabled,
    clearable: clearableProp,
    name,
    form,
    icon,
    leading,
    trailing,
    onvaluechange,
    onvaluecommit,
    label,
    labelPlacement,
    description,
    error,
    invalid,
    required,
    disabled,
    readonly,
    size,
    id,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: DateInputProps = $props();

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("DateInput", ["labelPlacement", "size", "clearable"]);
  const recipe = useRecipe(fieldRecipe, dateInputRecipe);

  // Annotated: it reads the field, which reads it.
  const entry: SegmentedEntry = new SegmentedEntry({
    adapter: dateAdapter({
      locale: () => config.locale,
      labels: () => config.labels.dateInput,
      min: () => min,
      max: () => max,
      isDateDisabled: () => isDateDisabled,
    }),
    value: () => value,
    set: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
    onchange: (next, detail) => onvaluechange?.(next, detail),
    oncommit: (next, detail) => onvaluecommit?.(next, detail),
    disabled: () => field.disabled,
    readonly: () => field.readonly,
    form: () => form,
  });
  const fieldInput = $derived({
    label,
    labelPlacement,
    description,
    error,
    invalid,
    required,
    disabled,
    readonly,
    size,
    id,
    "aria-label": rest["aria-label"],
    "aria-labelledby": rest["aria-labelledby"],
    "aria-describedby": rest["aria-describedby"],
    defaults: defaults(),
    filled: entry.complete,
    // The segments show their placeholders: the box is never empty for a label to rest in.
    alwaysFloated: true,
  });
  const field: FieldState = new FieldState({
    component: "DateInput",
    uid,
    kind: () => "box",
    labelable: false,
    input: () => fieldInput,
  });

  watchLeaving({
    root: () => field.root,
    own: () => [entry.group?.parentElement ?? null],
    settle: () => {
      entry.commit();
    },
  });

  const clearable = $derived(clearableProp ?? defaults()?.clearable ?? !field.required);
  const clears = $derived(clearable && entry.touched && !field.disabled && !field.readonly);

  /** Moves focus to the first empty segment, or to the first. */
  export function focus(): void {
    entry.focus();
  }
</script>

{#snippet control()}
  <SegmentedBox
    name="date-input"
    part={recipe.part}
    {classes}
    {icon}
    {leading}
    {trailing}
    clear={clears ? config.labels.dateInput.clear : undefined}
    onclear={() => {
      entry.clear();
    }}
  >
    <SegmentGroup
      bind:ref
      {entry}
      name="date-input"
      {field}
      {rest}
      {clearable}
      classes={{
        input: recipe.part("input", classes?.input),
        segment: recipe.part("segment", classes?.segment),
        literal: recipe.part("literal", classes?.literal),
      }}
    />
  </SegmentedBox>
{/snippet}

<FieldFrame
  name="date-input"
  {field}
  {recipe}
  class={className}
  {classes}
  attributes={{
    "data-icon": icon && !leading ? "" : undefined,
    "data-incomplete": entry.incomplete ? "" : undefined,
    "data-unavailable": entry.unavailable ? "" : undefined,
  }}
  {control}
  submit={{ name, value: value ?? "", form }}
/>
