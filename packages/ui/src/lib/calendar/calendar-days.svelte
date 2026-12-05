<!-- Internal. One month of days, in `date` and `range` mode: a grid whose cells take focus. -->
<script lang="ts">
  import { calendarMonth } from "../dates/grid.js";
  import { parseIsoMonth } from "../dates/iso.js";
  import { weekdayNames } from "../dates/locale.js";
  import { cellName } from "./names.js";
  import type { CalendarMonthProps } from "./panel.js";

  let {
    calendar,
    part,
    classes,
    month,
    titleId,
    weekNumbers = false,
    fixedWeeks = true,
    day: content,
    describedBy,
  }: CalendarMonthProps = $props();

  const grid = $derived.by(() => {
    const { year, month: number } = parseIsoMonth(month) ?? { year: 2000, month: 1 };
    const { firstDayOfWeek, today } = calendar;
    return calendarMonth(year, number, { firstDayOfWeek, fixedWeeks, today });
  });
  const names = $derived(weekdayNames(calendar.locale, "long", calendar.firstDayOfWeek));
  const short = $derived(weekdayNames(calendar.locale, "short", calendar.firstDayOfWeek));
  const columns = $derived(weekNumbers ? "" : undefined);
</script>

<div
  role="grid"
  data-ui="calendar.grid"
  aria-labelledby={titleId}
  aria-describedby={describedBy}
  aria-multiselectable={calendar.mode === "range" ? true : undefined}
  aria-readonly={calendar.readonly ? true : undefined}
  class={part("grid", classes?.grid)}
>
  <div
    role="row"
    data-ui="calendar.weekdays"
    data-week-numbers={columns}
    class={part("weekdays", classes?.weekdays)}
  >
    {#if weekNumbers}
      <div role="columnheader" data-ui="calendar.weekday" class={part("weekday", classes?.weekday)}>
        {calendar.labels.week}
      </div>
    {/if}
    {#each short as name, index (index)}
      <div
        role="columnheader"
        data-ui="calendar.weekday"
        aria-label={names.at(index)}
        class={part("weekday", classes?.weekday)}
      >
        {name}
      </div>
    {/each}
  </div>
  <!-- By place and not by date: a cell keeps its element when the month changes, and the
       focus that is on one is not lost between two keys. -->
  {#each grid.weeks as week, row (row)}
    <div
      role="row"
      data-ui="calendar.week"
      data-week-numbers={columns}
      class={part("week", classes?.week)}
    >
      {#if weekNumbers}
        <div
          role="rowheader"
          data-ui="calendar.week-number"
          aria-label={calendar.labels.weekOf(week.week, week.weekYear)}
          class={part("weekNumber", classes?.weekNumber)}
        >
          {week.week}
        </div>
      {/if}
      {#each week.days as day, column (column)}
        <!-- A day of the next month that has a panel of its own is chosen there. -->
        {@const twin = day.outside && calendar.shows(day.iso)}
        {@const flags = calendar.flags(day.iso)}
        {@const reachable = !twin && !calendar.disabled && !calendar.unreachable(day.iso)}
        {@const active = !twin && day.iso === calendar.active}
        {@const selected = !twin && flags.selected}
        <div
          role="gridcell"
          data-ui="calendar.cell"
          data-unit={twin ? undefined : day.iso}
          tabindex={reachable ? (active ? 0 : -1) : undefined}
          aria-selected={selected}
          aria-current={day.today ? "date" : undefined}
          aria-disabled={!reachable || calendar.unavailable(day.iso) ? true : undefined}
          data-active={active ? "" : undefined}
          data-outside={day.outside ? "" : undefined}
          data-twin={twin ? "" : undefined}
          data-weekday={day.weekday}
          data-range-start={!twin && flags.rangeStart ? "" : undefined}
          data-range-end={!twin && flags.rangeEnd ? "" : undefined}
          data-in-range={!twin && flags.inRange ? "" : undefined}
          data-preview={!twin && flags.preview ? "" : undefined}
          class={part("cell", classes?.cell)}
        >
          <!-- The day whole, as content and not as an `aria-label`: VoiceOver reads what a
               cell holds after its label, the number once more, or "blank" where the number
               is hidden. -->
          <span class="sr-only">{cellName(calendar.locale, day.iso, calendar.labels, flags)}</span>
          {#if content}
            {@render content({
              day,
              selected,
              active,
              inRange: flags.inRange,
              rangeStart: flags.rangeStart,
              rangeEnd: flags.rangeEnd,
            })}
          {:else}
            <span aria-hidden="true">{day.day}</span>
          {/if}
        </div>
      {/each}
    </div>
  {/each}
</div>
