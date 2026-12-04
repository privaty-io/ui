<!-- Internal. One month of ISO weeks, in `week` mode: a list whose rows are the options. The
     days in a row are only text, and the row's name says them. -->
<script lang="ts">
  import { calendarMonth } from "../dates/grid.js";
  import { parseIsoMonth } from "../dates/iso.js";
  import { weekdayNames } from "../dates/locale.js";
  import { weekName } from "./names.js";
  import type { CalendarMonthProps } from "./panel.js";

  let {
    calendar,
    part,
    classes,
    month,
    titleId,
    fixedWeeks = true,
    describedBy,
  }: CalendarMonthProps = $props();

  // A row is an ISO week only when it starts on Monday, whatever the locale's week does.
  const grid = $derived.by(() => {
    const { year, month: number } = parseIsoMonth(month) ?? { year: 2000, month: 1 };
    return calendarMonth(year, number, { firstDayOfWeek: 1, fixedWeeks, today: calendar.today });
  });
  const short = $derived(weekdayNames(calendar.locale, "short", 1));
</script>

<div
  data-ui="calendar.weekdays"
  data-week-numbers=""
  aria-hidden="true"
  class={part("weekdays", classes?.weekdays)}
>
  <div data-ui="calendar.weekday" class={part("weekday", classes?.weekday)}>
    {calendar.labels.week}
  </div>
  {#each short as name, index (index)}
    <div data-ui="calendar.weekday" class={part("weekday", classes?.weekday)}>{name}</div>
  {/each}
</div>
<div
  role="listbox"
  data-ui="calendar.grid"
  aria-labelledby={titleId}
  aria-describedby={describedBy}
  aria-readonly={calendar.readonly ? true : undefined}
  class={part("grid", classes?.grid)}
>
  {#each grid.weeks as week, row (row)}
    {@const monday = week.days.at(0)?.iso ?? ""}
    {@const reachable = !calendar.disabled && !calendar.unreachable(monday)}
    {@const active = monday === calendar.active}
    <div
      role="option"
      data-ui="calendar.week"
      data-week-numbers=""
      data-unit={monday}
      tabindex={reachable ? (active ? 0 : -1) : undefined}
      aria-label={weekName(calendar.locale, monday, calendar.labels)}
      aria-selected={monday === calendar.chosen}
      aria-disabled={!reachable || calendar.unavailable(monday) ? true : undefined}
      data-active={active ? "" : undefined}
      class={part("week", classes?.week)}
    >
      <div
        data-ui="calendar.week-number"
        aria-hidden="true"
        class={part("weekNumber", classes?.weekNumber)}
      >
        {week.week}
      </div>
      {#each week.days as day, column (column)}
        <div
          data-ui="calendar.cell"
          aria-hidden="true"
          aria-current={day.today ? "date" : undefined}
          data-outside={day.outside ? "" : undefined}
          data-weekday={day.weekday}
          class={part("cell", classes?.cell)}
        >
          {day.day}
        </div>
      {/each}
    </div>
  {/each}
</div>
