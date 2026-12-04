<!-- Internal. The navigation of a calendar: a step back and on, and a jump to a month or a year. -->
<script lang="ts">
  import { getUiConfig } from "../config/context.svelte.js";
  import { formatIsoMonth, parseIsoMonth } from "../dates/iso.js";
  import { monthNames } from "../dates/locale.js";
  import IconButton from "../icon-button/icon-button.svelte";
  import Select from "../select/select.svelte";
  import type { CalendarPanelProps } from "./panel.js";

  let { calendar, part, classes, size }: CalendarPanelProps = $props();

  const config = getUiConfig();
  const yearly = $derived(calendar.mode === "month");
  const view = $derived(parseIsoMonth(calendar.view) ?? { year: 2000, month: 1 });

  function outside(month: number): boolean {
    const iso = formatIsoMonth(view.year, month);
    const { min, max } = calendar.bounds;
    return (
      (min !== undefined && iso < min.slice(0, 7)) || (max !== undefined && iso > max.slice(0, 7))
    );
  }

  const months = $derived(
    monthNames(calendar.locale).map((label, index) => ({
      value: index + 1,
      label,
      disabled: outside(index + 1),
    })),
  );
  // From bound to bound. Without one, a hundred years to that side of the year on display.
  const years = $derived.by(() => {
    const { min, max } = calendar.bounds;
    const first = min === undefined ? view.year - 100 : Number(min.slice(0, 4));
    const last = max === undefined ? view.year + 100 : Number(max.slice(0, 4));
    return Array.from({ length: Math.max(last - first, 0) + 1 }, (_, index) => first + index);
  });
</script>

{#snippet step(direction: -1 | 1)}
  {@const back = direction === -1}
  <!-- At a bound it stays a tab stop and says so: a button that is disabled drops the focus
       it has, and in a popup that reads as the focus leaving. -->
  <IconButton
    data-ui={back ? "calendar.previous" : "calendar.next"}
    icon={back ? config.icons.chevronLeft : config.icons.chevronRight}
    label={yearly
      ? back
        ? calendar.labels.previousYear
        : calendar.labels.nextYear
      : back
        ? calendar.labels.previousMonth
        : calendar.labels.nextMonth}
    tooltip={false}
    {size}
    disabled={calendar.disabled}
    aria-disabled={calendar.canStep(direction) ? undefined : "true"}
    class={part(back ? "previous" : "next", back ? classes?.previous : classes?.next)}
    onclick={() => {
      calendar.step(direction);
    }}
  />
{/snippet}

<div
  data-ui="calendar.header"
  data-panels={calendar.panels}
  class={part("header", classes?.header)}
>
  {@render step(-1)}
  <!-- With two months they stand over the first, and the name of the second over its own. -->
  <!-- Where a calendar is squeezed, the month's name is what gives: a year is never cut. -->
  <div class="flex min-w-0 flex-1 basis-0 justify-center gap-0.5">
    {#if !yearly}
      <Select
        data-ui="calendar.month-select"
        class="min-w-0"
        aria-label={calendar.labels.month}
        options={months}
        value={view.month}
        {size}
        clearable={false}
        disabled={calendar.disabled}
        classes={{ control: part("monthSelect", classes?.monthSelect) }}
        onvaluechange={(month) => {
          if (month !== null) calendar.jump(formatIsoMonth(view.year, month));
        }}
      />
    {/if}
    <Select
      data-ui="calendar.year-select"
      class="shrink-0"
      aria-label={calendar.labels.year}
      options={years}
      value={view.year}
      {size}
      clearable={false}
      disabled={calendar.disabled}
      classes={{ control: part("yearSelect", classes?.yearSelect) }}
      onvaluechange={(year) => {
        if (year !== null) calendar.jump(formatIsoMonth(year, view.month));
      }}
    />
  </div>
  {#if calendar.panels === 2}<div class="flex-1 basis-0" aria-hidden="true"></div>{/if}
  {@render step(1)}
</div>
