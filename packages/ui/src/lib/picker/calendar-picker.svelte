<!-- Internal. A picker with a calendar in its popup. `DatePicker`, `MonthPicker` and
     `WeekPicker` are this, each with its mode, its name, its recipe and its labels. -->
<script lang="ts">
  import { onMount } from "svelte";
  import CalendarPanel from "../calendar/calendar-panel.svelte";
  import { CalendarState } from "../calendar/calendar-state.svelte.js";
  import { getUiConfig } from "../config/context.svelte.js";
  import ControlButton from "../field/control-button.svelte";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import { watchLeaving } from "../field/leaving.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { dateAdapter } from "../segments/date-adapter.js";
  import { monthAdapter } from "../segments/month-adapter.js";
  import SegmentGroup from "../segments/segment-group.svelte";
  import SegmentedBox from "../segments/segmented-box.svelte";
  import { SegmentedEntry } from "../segments/segmented-entry.svelte.js";
  import { weekAdapter } from "../segments/week-adapter.js";
  import { calendarRecipe } from "../theme/recipes.js";
  import PickerPopup from "./picker-popup.svelte";
  import { Picker } from "./picker.svelte.js";
  import type { CalendarPickerProps } from "./types.js";

  let {
    setup,
    value = $bindable(),
    defaultValue,
    open: openProp = $bindable(),
    visibleMonth = $bindable(),
    min,
    max,
    isDateDisabled,
    clearable: clearableProp,
    name,
    form,
    icon,
    leading,
    trailing,
    weekNumbers,
    fixedWeeks,
    firstDayOfWeek,
    today,
    todayButton,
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
  }: CalendarPickerProps = $props();
  const open = $derived(openProp ?? false);

  const uid = $props.id();
  const config = getUiConfig();
  // svelte-ignore state_referenced_locally (a picker is what it was created as)
  const { mode, name: ui, component, recipe } = setup;
  const defaults = $derived(setup.defaults());
  const labels = $derived(setup.labels());
  const calendarStyle = useRecipe(calendarRecipe);

  const limits = { min: () => min, max: () => max, isDateDisabled: () => isDateDisabled };
  const locale = (): string | undefined => config.locale;
  const names = () => config.labels.dateInput;
  const adapter =
    mode === "month"
      ? monthAdapter({ ...limits, locale, labels: names })
      : mode === "week"
        ? weekAdapter({ ...limits, labels: () => config.labels.weekPicker, names })
        : dateAdapter({ ...limits, locale, labels: names });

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
    defaults,
    filled: entry.complete,
    // The segments show their placeholders: the box is never empty for a label to rest in.
    alwaysFloated: true,
  });
  const field: FieldState = new FieldState({
    component,
    uid,
    kind: () => "box",
    labelable: false,
    input: () => fieldInput,
  });
  const locked = $derived(field.disabled || field.readonly);

  // Before the picker: one that starts open asks it at once where its popup starts.
  const calendar = new CalendarState({
    mode,
    value: () => value,
    // A pick takes the place of whatever was typed, and is settled at once.
    change: (next) => {
      if (typeof next === "string") entry.pick(next);
    },
    view: () => visibleMonth,
    writeView: (month, byUser) => {
      visibleMonth = month;
      if (byUser) onvisiblemonthchange?.(month, {});
    },
    min: () => min,
    max: () => max,
    isDateDisabled: () => isDateDisabled,
    firstDayOfWeek: () => firstDayOfWeek ?? defaults?.firstDayOfWeek,
    today: () => today,
    onpick: () => {
      if (closeOnSelect ?? defaults?.closeOnSelect ?? true) picker.close("select");
    },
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
    box: () => entry.group?.parentElement ?? null,
    into: () => picker.overlay.surface?.querySelector<HTMLElement>("[data-active]") ?? null,
    locked: () => locked,
    onopen: () => {
      calendar.home();
    },
    closeOnEscape: () => closeOnEscape ?? defaults?.closeOnEscape,
    closeOnOutsidePress: () => closeOnOutsidePress ?? defaults?.closeOnOutsidePress,
    closeOnFocusOut: () => closeOnFocusOut ?? defaults?.closeOnFocusOut,
    keepMounted: () => keepMounted ?? defaults?.keepMounted,
  });

  onMount(() => {
    calendar.mount();
  });

  watchLeaving({
    root: () => field.root,
    own: () => [picker.box, picker.overlay.surface],
    settle: () => {
      entry.commit();
    },
  });

  const clearable = $derived(clearableProp ?? defaults?.clearable ?? !field.required);
  const clears = $derived(clearable && entry.touched && field.tools);
  const now = $derived(calendar.today);
  // The popup is named as the field is: by its label, or by what the consumer gave.
  const labelledBy = $derived(
    label === undefined ? (rest["aria-labelledby"] ?? undefined) : field.labelId,
  );
  const named = $derived(label === undefined ? (rest["aria-label"] ?? undefined) : undefined);

  /** Moves focus to the first empty segment, or to the first. */
  export function focus(): void {
    entry.focus();
  }
</script>

{#snippet buttons()}
  <ControlButton
    name="{ui}.button"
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
    name={ui}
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
      name={ui}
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
    name={ui}
    title={label}
    {labelledBy}
    label={named}
    part={recipe.part}
    {classes}
    today={(todayButton ?? defaults?.todayButton ?? false)
      ? {
          text: labels.today,
          class: recipe.part("today", classes?.today),
          disabled: now === undefined || calendar.unavailable(now),
          run: () => {
            if (now !== undefined) calendar.pick(now);
          },
        }
      : undefined}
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
    placement={placement ?? defaults?.placement}
    offset={offset ?? defaults?.offset}
    {flip}
    {shift}
    {viewportPadding}
    {matchAnchorWidth}
  >
    <!-- The calendar without its field: the popup is its box, and the field's label its name. -->
    <div
      data-ui="calendar"
      data-mode={mode}
      data-size={field.size}
      class={calendarStyle.root({ size: field.size })}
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
          weekNumbers={mode === "week" || (weekNumbers ?? defaults?.weekNumbers ?? false)}
          fixedWeeks={fixedWeeks ?? defaults?.fixedWeeks ?? true}
          {day}
        />
      </div>
    </div>
  </PickerPopup>
{/snippet}

<FieldFrame
  name={ui}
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
