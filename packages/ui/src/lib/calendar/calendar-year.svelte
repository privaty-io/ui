<!-- Internal. The twelve months of the year on display, in `month` mode. -->
<script lang="ts">
  import { formatIsoDate, parseIsoMonth } from "../dates/iso.js";
  import { monthNames } from "../dates/locale.js";
  import { viewName } from "./names.js";
  import type { CalendarPanelProps } from "./panel.js";

  let { calendar, part, classes, describedBy }: CalendarPanelProps = $props();

  const rows = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
    [10, 11, 12],
  ];
  const year = $derived(parseIsoMonth(calendar.view)?.year ?? 2000);
  const short = $derived(monthNames(calendar.locale, "short"));
  const current = $derived(calendar.today?.slice(0, 7));
</script>

<div
  role="grid"
  data-ui="calendar.grid"
  aria-label={viewName(calendar.locale, calendar.view, true)}
  aria-describedby={describedBy}
  aria-readonly={calendar.readonly ? true : undefined}
  class={part("grid", classes?.grid)}
>
  {#each rows as row, index (index)}
    <div role="row" data-ui="calendar.row" class={part("row", classes?.row)}>
      {#each row as month (month)}
        {@const first = formatIsoDate(year, month, 1)}
        {@const reachable = !calendar.disabled && !calendar.unreachable(first)}
        {@const active = first === calendar.active}
        <div
          role="gridcell"
          data-ui="calendar.cell"
          data-unit={first}
          tabindex={reachable ? (active ? 0 : -1) : undefined}
          aria-selected={first === calendar.chosen}
          aria-current={first.slice(0, 7) === current ? "date" : undefined}
          aria-disabled={!reachable || calendar.unavailable(first) ? true : undefined}
          data-active={active ? "" : undefined}
          class={part("cell", classes?.cell)}
        >
          <!-- Its name is its content, as a day's is. -->
          <span class="sr-only">{viewName(calendar.locale, first.slice(0, 7))}</span>
          <span aria-hidden="true">{short.at(month - 1)}</span>
        </div>
      {/each}
    </div>
  {/each}
</div>
