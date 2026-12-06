<script lang="ts">
  import { DEV } from "esm-env";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import ControlButton from "../field/control-button.svelte";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import { watchLeaving } from "../field/leaving.svelte.js";
  import { watchModality } from "../focus-scope/focus.js";
  import PickerPopup from "../picker/picker-popup.svelte";
  import { Picker } from "../picker/picker.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { writtenOut } from "../segments/segment-edits.js";
  import SegmentGroup from "../segments/segment-group.svelte";
  import SegmentedBox from "../segments/segmented-box.svelte";
  import { SegmentedEntry } from "../segments/segmented-entry.svelte.js";
  import { timeAdapter } from "../segments/time-adapter.js";
  import { fieldRecipe, timePickerRecipe } from "../theme/recipes.js";
  import TimeList from "./time-list.svelte";
  import { nearestTime, timeNow, timesBetween } from "./times.js";
  import { timePickerDefaultable, type TimePickerProps } from "./types.js";

  let {
    value = $bindable(),
    defaultValue,
    open: openProp = $bindable(),
    granularity,
    hourCycle,
    step,
    min,
    max,
    clearable: clearableProp,
    name,
    form,
    icon,
    leading,
    trailing,
    placement,
    offset,
    flip,
    shift,
    viewportPadding,
    matchAnchorWidth,
    presentation,
    closeOnEscape,
    closeOnOutsidePress,
    closeOnFocusOut,
    closeOnSelect,
    keepMounted,
    onvaluechange,
    onvaluecommit,
    onopenchange,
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
  }: TimePickerProps = $props();
  const open = $derived(openProp ?? false);

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("TimePicker", timePickerDefaultable);
  const recipe = useRecipe(fieldRecipe, timePickerRecipe);
  const labels = $derived(config.labels.timePicker);
  const minutes = $derived(step ?? defaults()?.step ?? 30);
  const seconds = $derived((granularity ?? defaults()?.granularity) === "second");

  const adapter = timeAdapter({
    locale: () => config.locale,
    labels: () => config.labels.timeInput,
    hourCycle: () => hourCycle ?? defaults()?.hourCycle,
    granularity: () => granularity ?? defaults()?.granularity,
    step: () => minutes,
    min: () => min,
    max: () => max,
  });
  // Annotated: it reads the field, which reads it.
  const entry: SegmentedEntry = new SegmentedEntry({
    adapter,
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
    component: "TimePicker",
    uid,
    kind: () => "box",
    labelable: false,
    input: () => fieldInput,
  });
  const locked = $derived(field.disabled || field.readonly);

  // Each time as the field would write it. Before the picker: one that starts open asks at
  // once where its list starts.
  const times = $derived(
    timesBetween({ min, max, step: minutes, seconds }).map((time) => ({
      value: time,
      text: writtenOut(adapter, time),
    })),
  );
  // The row the keyboard is on.
  let active = $state(-1);
  // The list starts on the chosen time, else on the one nearest the value, else nearest now.
  function start(): number {
    const all = times.map((time) => time.value);
    const chosen = value === null || value === undefined ? -1 : all.indexOf(value);
    if (chosen !== -1) return chosen;
    const near = nearestTime(all, value);
    return near === -1 ? nearestTime(all, timeNow()) : near;
  }

  // Annotated: where focus goes in its popup is asked of the popup it opens.
  const picker: Picker = new Picker({
    id: () => field.id,
    popup: "listbox",
    open: () => open,
    write: (next) => {
      openProp = next;
    },
    onopenchange: () => onopenchange,
    presentation: () => presentation,
    box: () => entry.group?.parentElement ?? null,
    into: () => {
      const row = picker.overlay.surface?.querySelector<HTMLElement>("[data-active]") ?? null;
      // In a sheet the list does not scroll: the sheet's body does.
      const scroller = picker.sheet ? '[data-ui="sheet.body"]' : '[role="listbox"]';
      const list = row?.closest<HTMLElement>(scroller);
      // The row it starts on stands in the middle of what can be seen of the list.
      if (row && list) {
        const [box, at] = [list.getBoundingClientRect(), row.getBoundingClientRect()];
        list.scrollTop += at.top - box.top - (list.clientHeight - at.height) / 2;
      }
      return row;
    },
    locked: () => locked,
    onopen: () => {
      active = start();
    },
    closeOnEscape: () => closeOnEscape ?? defaults()?.closeOnEscape,
    closeOnOutsidePress: () => closeOnOutsidePress ?? defaults()?.closeOnOutsidePress,
    closeOnFocusOut: () => closeOnFocusOut ?? defaults()?.closeOnFocusOut,
    keepMounted: () => keepMounted ?? defaults()?.keepMounted,
  });

  watchLeaving({
    root: () => field.root,
    own: () => [picker.box, picker.overlay.surface],
    settle: () => {
      entry.commit();
    },
  });
  // A row that a key led to shows a ring, and nobody notes keys before a layer has opened.
  $effect(() => {
    watchModality();
  });
  $effect(() => {
    if (DEV && times.length > 300) {
      console.warn(
        `[@privaty/ui] TimePicker: a step of ${String(minutes)} lists ${String(times.length)} times. Raise the step, or narrow min and max.`,
      );
    }
  });

  const clearable = $derived(clearableProp ?? defaults()?.clearable ?? !field.required);
  const clears = $derived(clearable && entry.touched && field.tools);
  // The list is named as the field is: by its label, or by what the consumer gave.
  const labelledBy = $derived(
    label === undefined ? (rest["aria-labelledby"] ?? undefined) : field.labelId,
  );
  const named = $derived(label === undefined ? (rest["aria-label"] ?? undefined) : undefined);
  const listId = $derived(`${picker.popupId}-list`);

  /** Moves focus to the first empty segment, or to the first. */
  export function focus(): void {
    entry.focus();
  }
</script>

{#snippet buttons()}
  <ControlButton
    name="time-picker.button"
    icon="clock"
    aria-label={labels.open}
    disabled={field.disabled}
    aria-disabled={field.shownReadonly ? true : undefined}
    class={recipe.part("button", classes?.button)}
    {...picker.triggerProps}
    aria-controls={open ? listId : undefined}
  />
{/snippet}

{#snippet control()}
  <SegmentedBox
    name="time-picker"
    part={recipe.part}
    {classes}
    {icon}
    {leading}
    {trailing}
    clear={clears ? labels.clear : undefined}
    onclear={() => {
      entry.clear();
    }}
    {buttons}
  >
    <SegmentGroup
      bind:ref
      {entry}
      name="time-picker"
      {field}
      {rest}
      {clearable}
      opens={!locked}
      classes={{
        input: recipe.part("input", classes?.input),
        segment: recipe.part("segment", classes?.segment),
        literal: recipe.part("literal", classes?.literal),
      }}
    />
  </SegmentedBox>
{/snippet}

{#snippet popup()}
  <PickerPopup
    {picker}
    name="time-picker"
    title={label}
    {labelledBy}
    label={named}
    plain
    part={recipe.part}
    {classes}
    clear={clears
      ? {
          text: labels.clear,
          run: () => {
            entry.clear();
            picker.close("select");
          },
        }
      : undefined}
    placement={placement ?? defaults()?.placement}
    offset={offset ?? defaults()?.offset}
    {flip}
    {shift}
    {viewportPadding}
    matchAnchorWidth={matchAnchorWidth ?? defaults()?.matchAnchorWidth ?? true}
  >
    <TimeList
      id={listId}
      {times}
      {value}
      {active}
      onmove={(index) => {
        active = index;
      }}
      onchoose={(time) => {
        // What was typed is replaced, and the time is settled at once.
        if (time !== value) entry.pick(time);
        if (closeOnSelect ?? defaults()?.closeOnSelect ?? true) picker.close("select");
      }}
      labelledBy={picker.sheet ? `${picker.popupId}-title` : labelledBy}
      label={named}
      size={field.size}
      sheet={picker.sheet}
      {recipe}
      {classes}
    />
  </PickerPopup>
{/snippet}

<FieldFrame
  name="time-picker"
  {field}
  {recipe}
  class={className}
  {classes}
  attributes={{
    "data-icon": icon && !leading ? "" : undefined,
    "data-incomplete": entry.incomplete ? "" : undefined,
    "data-unavailable": entry.unavailable ? "" : undefined,
    "data-open": open ? "" : undefined,
  }}
  {control}
  aside={popup}
  submit={{ name, value: value ?? "", form }}
/>
