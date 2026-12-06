<script lang="ts">
  import { DEV } from "esm-env";
  import { onMount } from "svelte";
  import CalendarPanel from "../calendar/calendar-panel.svelte";
  import { CalendarState } from "../calendar/calendar-state.svelte.js";
  import { rangeOf } from "../calendar/selection.js";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import ControlButton from "../field/control-button.svelte";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import { watchLeaving } from "../field/leaving.svelte.js";
  import PickerPopup from "../picker/picker-popup.svelte";
  import { Picker } from "../picker/picker.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import SegmentGroup from "../segments/segment-group.svelte";
  import SegmentedBox from "../segments/segmented-box.svelte";
  import { calendarRecipe, dateRangePickerRecipe, fieldRecipe } from "../theme/recipes.js";
  import DateRangePresets from "./date-range-presets.svelte";
  import { inOrder, RangeEntry } from "./range-entry.svelte.js";
  import { dateRangePickerDefaultable, type DateRangePickerProps } from "./types.js";

  let {
    value = $bindable(),
    defaultValue,
    open: openProp = $bindable(),
    visibleMonth = $bindable(),
    startName,
    endName,
    form,
    min,
    max,
    isDateDisabled,
    clearable: clearableProp,
    months,
    presets,
    icon,
    leading,
    trailing,
    weekNumbers,
    fixedWeeks,
    firstDayOfWeek,
    today,
    day,
    footer,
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
    onvisiblemonthchange,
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
  }: DateRangePickerProps = $props();
  const open = $derived(openProp ?? false);

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("DateRangePicker", dateRangePickerDefaultable);
  const recipe = useRecipe(fieldRecipe, dateRangePickerRecipe);
  const calendarStyle = useRecipe(calendarRecipe);
  const labels = $derived(config.labels.dateRangePicker);
  let input = $state<HTMLDivElement | null>(null);

  // Annotated: it reads the field, which reads it.
  const entry: RangeEntry = new RangeEntry({
    dates: {
      locale: () => config.locale,
      labels: () => config.labels.dateInput,
      min: () => min,
      max: () => max,
      isDateDisabled: () => isDateDisabled,
    },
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
    separator: () => labels.separator,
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
    component: "DateRangePicker",
    uid,
    kind: () => "box",
    labelable: false,
    input: () => fieldInput,
  });
  const locked = $derived(field.disabled || field.readonly);
  const closes = $derived(closeOnSelect ?? defaults()?.closeOnSelect ?? true);

  // Before the picker: one that starts open asks it at once where its popup starts.
  const calendar = new CalendarState({
    mode: "range",
    // Two dates that were typed the wrong way round are a range all the same.
    value: () => inOrder(rangeOf(value)),
    change: (next, complete) => {
      entry.write(rangeOf(next), complete);
    },
    view: () => visibleMonth,
    writeView: (month, byUser) => {
      visibleMonth = month;
      if (byUser) onvisiblemonthchange?.(month, {});
    },
    // A sheet has room for one month.
    months: () => (picker.sheet ? 1 : (months ?? defaults()?.months ?? 2)),
    min: () => min,
    max: () => max,
    isDateDisabled: () => isDateDisabled,
    firstDayOfWeek: () => firstDayOfWeek ?? defaults()?.firstDayOfWeek,
    today: () => today,
    onpick: (complete) => {
      if (complete && closes) picker.close("select");
    },
  });
  onMount(() => {
    calendar.mount();
  });

  // Annotated: where focus goes in its popup is asked of the popup it opens.
  const picker: Picker = new Picker({
    id: () => field.id,
    open: () => open,
    write: (next) => {
      openProp = next;
    },
    onopenchange: () => onopenchange,
    presentation: () => presentation,
    box: () => input?.parentElement ?? null,
    into: () => picker.overlay.surface?.querySelector<HTMLElement>("[data-active]") ?? null,
    locked: () => locked,
    onopen: () => {
      calendar.home();
    },
    closeOnEscape: () => closeOnEscape ?? defaults()?.closeOnEscape,
    closeOnOutsidePress: () => closeOnOutsidePress ?? defaults()?.closeOnOutsidePress,
    closeOnFocusOut: () => closeOnFocusOut ?? defaults()?.closeOnFocusOut,
    keepMounted: () => keepMounted ?? defaults()?.keepMounted,
  });

  watchLeaving({
    root: () => field.root,
    own: () => [picker.box, picker.overlay.surface],
    // The box changes size where two dates stand on two lines and one of them is emptied.
    resizes: true,
    settle: () => {
      entry.settle();
    },
  });

  const clearable = $derived(clearableProp ?? defaults()?.clearable ?? !field.required);
  const clears = $derived(clearable && entry.touched && field.tools);
  // What is submitted is in order, whether or not it was settled.
  const submitted = $derived(inOrder(entry.range));
  // The popup is named as the field is: by its label, or by what the consumer gave.
  const labelledBy = $derived(
    label === undefined ? (rest["aria-labelledby"] ?? undefined) : field.labelId,
  );
  const named = $derived(label === undefined ? (rest["aria-label"] ?? undefined) : undefined);
  const group = $derived(field.groupProps);
  const part = $derived({
    input: recipe.part("input", classes?.input),
    segment: recipe.part("segment", classes?.segment),
    literal: recipe.part("literal", classes?.literal),
  });

  $effect(() => {
    if (DEV && "name" in rest) {
      console.warn(
        "[@privaty/ui] DateRangePicker: a range is submitted by `startName` and `endName`.",
      );
    }
  });

  /** Moves focus to the first empty segment, or to the first of the start. */
  export function focus(): void {
    entry.focus();
  }
</script>

{#snippet buttons()}
  <ControlButton
    name="date-range-picker.button"
    icon="calendar"
    aria-label={labels.open}
    disabled={field.disabled}
    aria-disabled={field.shownReadonly ? true : undefined}
    class={recipe.part("button", classes?.button)}
    {...picker.triggerProps}
  />
{/snippet}

{#snippet control()}
  <SegmentedBox
    name="date-range-picker"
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
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (no tab stop: a press beside the dates
         lands here, and is passed on to a segment) -->
    <div
      data-ui="date-range-picker.input"
      {...rest}
      {...group}
      bind:this={
        () => input,
        (node) => {
          input = node;
          ref = node;
        }
      }
      role="group"
      tabindex={field.disabled ? undefined : -1}
      aria-disabled={field.disabled ? true : undefined}
      class={part.input}
      {@attach entry.attach}
    >
      <SegmentGroup
        entry={entry.start}
        name="date-range-picker"
        {field}
        own={{ part: "start", id: `${group.id}-start`, label: labels.start }}
        {clearable}
        opens={!locked}
        classes={{ ...part, input: recipe.part("start", classes?.start) }}
      />
      <span
        data-ui="date-range-picker.separator"
        aria-hidden="true"
        class={recipe.part("separator", classes?.separator)}>{labels.separator}</span
      >
      <SegmentGroup
        entry={entry.end}
        name="date-range-picker"
        {field}
        own={{ part: "end", id: `${group.id}-end`, label: labels.end }}
        {clearable}
        opens={!locked}
        classes={{ ...part, input: recipe.part("end", classes?.end) }}
      />
    </div>
  </SegmentedBox>
{/snippet}

{#snippet popup()}
  <PickerPopup
    {picker}
    name="date-range-picker"
    title={label}
    {labelledBy}
    label={named}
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
    {footer}
    placement={placement ?? defaults()?.placement}
    offset={offset ?? defaults()?.offset}
    {flip}
    {shift}
    {viewportPadding}
    {matchAnchorWidth}
  >
    <div class={picker.sheet ? "flex min-w-0 flex-col" : "flex min-w-0 gap-2"}>
      {#if presets && presets.length > 0}
        <DateRangePresets
          {presets}
          range={submitted}
          today={calendar.today}
          {min}
          {max}
          size={field.size}
          sheet={picker.sheet}
          label={labels.presets}
          {recipe}
          {classes}
          onchoose={(range) => {
            entry.write(range, true);
            if (closes) picker.close("select");
          }}
        />
      {/if}
      <!-- The calendar without its field: the popup is its box, and the field's label its name. -->
      <div
        data-ui="calendar"
        data-mode="range"
        data-size={field.size}
        class={calendarStyle.root({ size: field.size }, "min-w-0 flex-1")}
      >
        <div
          data-ui="calendar.control"
          role="group"
          aria-labelledby={labelledBy}
          aria-label={named}
          data-fill={picker.sheet ? "" : undefined}
          class={calendarStyle.part("control")}
        >
          <CalendarPanel
            {calendar}
            part={calendarStyle.part}
            size={field.size}
            weekNumbers={weekNumbers ?? defaults()?.weekNumbers ?? false}
            fixedWeeks={fixedWeeks ?? defaults()?.fixedWeeks ?? true}
            {day}
          />
        </div>
      </div>
    </div>
  </PickerPopup>
{/snippet}

<FieldFrame
  name="date-range-picker"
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
  submit={[
    { name: startName, value: submitted.start ?? "", form },
    { name: endName, value: submitted.end ?? "", form },
  ]}
/>
