<!-- Internal. The header and the grids of a calendar, around a `CalendarState`. The calendar
     draws it in its field, and a picker in its popup. -->
<script lang="ts">
  import { tick } from "svelte";
  import CalendarDays from "./calendar-days.svelte";
  import CalendarHeader from "./calendar-header.svelte";
  import CalendarWeeks from "./calendar-weeks.svelte";
  import CalendarYear from "./calendar-year.svelte";
  import { viewName } from "./names.js";
  import type { CalendarPanelProps } from "./panel.js";
  import { shiftMonth } from "./units.js";

  let { calendar, part, classes, ...shared }: CalendarPanelProps = $props();

  const uid = $props.id();
  let months = $state<HTMLDivElement | null>(null);

  const shown = $derived(
    Array.from({ length: calendar.panels }, (_, index) => shiftMonth(calendar.view, index)),
  );

  function unitOf(event: Event): string | undefined {
    if (!(event.target instanceof Element)) return undefined;
    return event.target.closest<HTMLElement>("[data-unit]")?.dataset.unit;
  }

  /** Moves focus to the active cell. */
  export function focus(): void {
    months?.querySelector<HTMLElement>("[data-active]")?.focus();
  }

  // The cell the keyboard is on is another element after a move. Until the page has caught up,
  // focus stays on the one it was on, so a key that follows at once is not lost. After a key
  // focus is moved whatever has become of that cell: one that is out of bounds in the new view
  // is no tab stop any more, and the browser has taken focus from it.
  function follow(byKey: boolean): void {
    void tick().then(() => {
      if (byKey || months?.contains(document.activeElement)) focus();
    });
  }
</script>

<CalendarHeader {calendar} {part} {classes} {...shared} />
<!-- svelte-ignore a11y_no_static_element_interactions (what every cell does is listened for
     here; the cells are the grid's, and the keyboard reaches each of them) -->
<div
  bind:this={months}
  data-ui="calendar.months"
  class={part("months", classes?.months)}
  onkeydown={(event) => {
    if (unitOf(event) === undefined) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    if (calendar.key(event, rtl)) follow(true);
  }}
  onclick={(event) => {
    const unit = unitOf(event);
    if (unit === undefined) return;
    calendar.pick(unit);
    follow(false);
  }}
  onmousedown={(event) => {
    // A press on what takes no focus (a day outside the bounds, the gap between two rows)
    // leaves focus where it is. In a popup it would be the focus leaving.
    if (event.target instanceof Element && !event.target.closest("[tabindex]")) {
      event.preventDefault();
    }
  }}
  onpointerover={(event) => {
    // A finger has no hover: the preview of a range follows the keyboard there.
    if (event.pointerType !== "touch") calendar.hovered = unitOf(event) ?? null;
  }}
  onpointerleave={() => {
    calendar.hovered = null;
  }}
  onfocusin={(event) => {
    calendar.focused = unitOf(event) !== undefined;
  }}
  onfocusout={() => {
    calendar.focused = false;
  }}
>
  {#if calendar.mode === "month"}
    <div data-ui="calendar.month" class={part("month", classes?.month)}>
      <CalendarYear {calendar} {part} {classes} {...shared} />
    </div>
  {:else}
    {#each shown as month, index (index)}
      {@const titleId = `${uid}-title-${index}`}
      <div data-ui="calendar.month" class={part("month", classes?.month)}>
        <!-- The first month is named by the selects for those who see them. -->
        <div
          id={titleId}
          data-ui="calendar.title"
          data-hidden={index === 0 ? "" : undefined}
          class={part("title", classes?.title)}
        >
          {viewName(calendar.locale, month)}
        </div>
        {#if calendar.mode === "week"}
          <CalendarWeeks {calendar} {part} {classes} {month} {titleId} {...shared} />
        {:else}
          <CalendarDays {calendar} {part} {classes} {month} {titleId} {...shared} />
        {/if}
      </div>
    {/each}
  {/if}
</div>
