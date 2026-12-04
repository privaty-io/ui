<script lang="ts">
  import { Button, Calendar, Tile, type CalendarDayArgs, type DateRange } from "@privaty/ui";

  // A fixed day, so that what the page shows is the same whenever it is looked at.
  const today = "2026-03-18";

  let date = $state<string | null>("2026-03-07");
  let range = $state<DateRange>({ start: null, end: null });
  let week = $state<string | null>("2026-W10");
  let month = $state<string | null>(null);
  let bounded = $state<string | null>(null);
  let stay = $state<DateRange>({ start: "2026-03-12", end: "2026-03-16" });
  let view = $state("2026-03");
  let live = $state<string | null>(null);
  let events = $state<string[]>([]);
  let submitted = $state("");

  function log(line: string): void {
    events = [line, ...events].slice(0, 4);
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    submitted = JSON.stringify([...new FormData(event.currentTarget)]);
  }

  const weekend = (day: string): boolean =>
    [0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay());
  const busy = new Set(["2026-03-10", "2026-03-11", "2026-03-24"]);
</script>

<h1 class="sr-only">Calendar</h1>

<Tile
  title="A day"
  description="The arrow keys move the active day and the view follows it; Enter or Space chooses. The selects in the header jump to a month or a year."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <div data-test="date">
      <Calendar
        label="Delivery date"
        description="Delivered between eight and four."
        bind:value={date}
        bind:visibleMonth={view}
        {today}
        onvaluechange={(next) => {
          log(`change ${String(next)}`);
        }}
        onvaluecommit={(next) => {
          log(`commit ${String(next)}`);
        }}
        onvisiblemonthchange={(next) => {
          log(`view ${next}`);
        }}
      />
    </div>
    <div class="grid content-start gap-3 text-ui-sm text-ui-muted">
      <span data-test="value">value: {String(date)}</span>
      <span data-test="view">visibleMonth: {view}</span>
      <span data-test="log">{events.join(" · ") || "nothing yet"}</span>
      <div class="flex flex-wrap gap-2">
        <Button
          size="sm"
          onclick={() => {
            date = "2027-01-15";
          }}>Set to 15 January 2027</Button
        >
        <Button
          size="sm"
          onclick={() => {
            view = "2026-08";
          }}>Show August</Button
        >
      </div>
    </div>
  </div>
</Tile>

<Tile
  title="A range, over two months"
  description="The first pick starts the range and the second completes it, the earlier day first. Until then the days to the pointer or the keyboard are previewed. Where the room is too narrow for two months there is one."
>
  <div data-test="range">
    <Calendar label="Stay" mode="range" months={2} bind:value={range} {today} />
  </div>
  <p class="mt-3 text-ui-sm text-ui-muted" data-test="range-value">
    {range.start ?? "none"} to {range.end ?? "none"}
  </p>
</Tile>

<Tile
  title="A week and a month"
  description="A week is a row, always from Monday, and the list of rows is what is chosen from. A month is one of twelve, and the header steps by years."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <div data-test="week">
      <Calendar label="Week" mode="week" bind:value={week} {today} />
      <p class="mt-3 text-ui-sm text-ui-muted" data-test="week-value">{String(week)}</p>
    </div>
    <div data-test="month">
      <Calendar label="Month" mode="month" bind:value={month} {today} />
      <p class="mt-3 text-ui-sm text-ui-muted" data-test="month-value">{String(month)}</p>
    </div>
  </div>
</Tile>

<Tile
  title="Bounds, days that are ruled out, and week numbers"
  description="Days outside the bounds cannot be reached: a key stops on the bound, and the step buttons say they are disabled but keep their focus. Days the function rules out can be reached and not chosen."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <div data-test="bounded">
      <Calendar
        label="Appointment"
        description="From 9 March to 17 April, not on weekends."
        bind:value={bounded}
        min="2026-03-09"
        max="2026-04-17"
        isDateDisabled={weekend}
        weekNumbers
        {today}
      />
    </div>
    <div data-test="sunday">
      <Calendar
        label="Weeks from Sunday"
        firstDayOfWeek={7}
        weekNumbers
        fixedWeeks={false}
        {today}
      />
    </div>
  </div>
</Tile>

{#snippet dotted({ day }: CalendarDayArgs)}
  <span class="relative">
    {day.day}
    {#if busy.has(day.iso)}
      <span class="absolute start-1/2 -bottom-1 size-1 -translate-x-1/2 rounded-full bg-current"
      ></span>
    {/if}
  </span>
{/snippet}

<Tile
  title="States, sizes and a day of your own"
  description="Read-only can be looked through and not changed. The day snippet replaces what is in a cell; the cell, its role and its states stay."
>
  <div class="flex flex-wrap items-start gap-6">
    <Calendar label="Small" size="sm" value="2026-03-07" {today} />
    <Calendar label="Large" size="lg" value="2026-03-07" {today} />
    <Calendar label="Invalid" error="Choose a day in the future." value="2026-03-07" {today} />
    <Calendar label="Read-only" readonly value="2026-03-07" {today} />
    <Calendar label="Disabled" disabled value="2026-03-07" {today} />
    <Calendar label="Shifts" day={dotted} value="2026-03-10" {today} />
  </div>
</Tile>

<Tile
  title="In a form"
  description="A hidden input carries the value, and a range has one for each end. A reset returns to where it started."
>
  <form class="grid gap-4" onsubmit={submit} data-test="form">
    <div class="grid gap-6 sm:grid-cols-2">
      <Calendar label="Day" name="day" value="2026-03-07" required {today} />
      <Calendar
        label="Stay"
        mode="range"
        startName="arrival"
        endName="departure"
        bind:value={stay}
        {today}
      />
    </div>
    <div class="flex flex-wrap items-center gap-3">
      <Button type="submit" variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
      <span class="text-ui-sm text-ui-muted" data-test="submitted">{submitted}</span>
    </div>
  </form>
</Tile>

<Tile
  title="Today, as the page finds it"
  description="Without a today of its own the calendar marks the current day once the page has come alive, so a server in another time zone and the browser never disagree."
>
  <div data-test="live">
    <Calendar label="Any day" bind:value={live} />
  </div>
</Tile>
