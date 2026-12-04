<script lang="ts">
  import {
    addDays,
    Button,
    DateRangePicker,
    monthRange,
    Tile,
    weekOf,
    weekRange,
    type DateRange,
    type DateRangePickerDetail,
    type DateRangePreset,
  } from "@privaty/ui";
  import ConfigRegion from "#lib/ConfigRegion.svelte";

  let stay = $state<DateRange | null>(null);
  let period = $state<DateRange>({ start: "2026-03-09", end: "2026-03-20" });
  let bounded = $state<DateRange>();
  let events = $state<string[]>([]);
  let submitted = $state("");

  const presets: DateRangePreset[] = [
    { label: "This week", range: (today) => weekRange(weekOf(today)) },
    { label: "Last 7 days", range: (today) => ({ start: addDays(today, -6), end: today }) },
    { label: "This month", range: (today) => monthRange(today.slice(0, 7)) },
    { label: "Q1 2026", range: { start: "2026-01-01", end: "2026-03-31" } },
  ];

  function log(kind: string, value: unknown, detail?: DateRangePickerDetail): void {
    const flags = Object.entries(detail ?? {})
      .filter(([, on]) => on)
      .map(([name]) => name);
    const text = typeof value === "string" ? value : JSON.stringify(value);
    events = [`${kind} ${text}${flags.length > 0 ? ` (${flags.join(", ")})` : ""}`, ...events];
    events = events.slice(0, 4);
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    submitted = JSON.stringify([...new FormData(event.currentTarget)]);
  }
</script>

<h1 class="sr-only">DateRangePicker</h1>

<Tile
  title="Two dates in one box"
  description="Each date is typed as in a DateInput, and the arrows cross from one to the other. The calendar takes a first pick and a second; the days between are shown while the pointer moves."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <div data-test="stay">
      <DateRangePicker
        label="Stay"
        description="Arrival and departure."
        bind:value={stay}
        onvaluechange={(next, detail) => {
          log("change", next, detail);
        }}
        onvaluecommit={(next, detail) => {
          log("commit", next, detail);
        }}
        onopenchange={(next, { reason }) => {
          log(next ? "open" : "close", reason);
        }}
      />
    </div>
    <div class="grid content-start gap-3 text-ui-sm text-ui-muted">
      <span data-test="value">value: {JSON.stringify(stay)}</span>
      <span data-test="log">{events.join(" · ") || "nothing yet"}</span>
      <div class="flex flex-wrap gap-2">
        <Button
          size="sm"
          onclick={() => {
            stay = { start: "2027-01-15", end: "2027-01-22" };
          }}>Set to a week in January 2027</Button
        >
        <Button
          size="sm"
          onclick={() => {
            stay = null;
          }}>Set to nothing</Button
        >
      </div>
    </div>
  </div>
</Tile>

<Tile
  title="Presets"
  description="Named ranges stand beside the calendar. One that is a function is given today's date. The one that is the value is marked."
>
  <div class="grid gap-4 sm:grid-cols-2" data-test="presets">
    <DateRangePicker label="Period" bind:value={period} {presets} today="2026-03-18" />
    <DateRangePicker
      label="One month, with week numbers"
      months={1}
      weekNumbers
      {presets}
      today="2026-03-18"
      max="2026-03-25"
    />
  </div>
  <p class="mt-3 text-ui-sm text-ui-muted" data-test="period">value: {JSON.stringify(period)}</p>
</Tile>

<Tile
  title="Where there is no room"
  description="In a box that is too narrow for both dates on one line, the end goes under the start and the box grows."
>
  <div class="grid gap-4 sm:grid-cols-[14rem_14rem_1fr]" data-test="narrow">
    <DateRangePicker label="Narrow" value={{ start: "2026-03-09", end: "2026-03-20" }} />
    <DateRangePicker
      label="Narrow, floating"
      labelPlacement="floating"
      value={{ start: "2026-03-09", end: "2026-03-20" }}
    />
    <ConfigRegion config={{ locale: "de" }}>
      <DateRangePicker
        label="de, bounded"
        bind:value={bounded}
        min="2026-03-10"
        max="2026-04-30"
        today="2026-03-18"
      />
    </ConfigRegion>
  </div>
</Tile>

<Tile title="Label placement, states and sizes">
  <div class="grid gap-4 sm:grid-cols-2" data-test="states">
    <DateRangePicker label="Floating" labelPlacement="floating" />
    <DateRangePicker label="At the start" labelPlacement="start" />
    <DateRangePicker label="Disabled" value={{ start: "2026-03-09", end: "2026-03-20" }} disabled />
    <DateRangePicker
      label="Read-only"
      value={{ start: "2026-03-09", end: "2026-03-20" }}
      readonly
    />
    <DateRangePicker
      label="Invalid"
      value={{ start: "2026-03-09", end: null }}
      error="An end is missing."
    />
    <DateRangePicker label="Required" required />
    <DateRangePicker label="Small" size="sm" value={{ start: "2026-03-09", end: "2026-03-20" }} />
    <DateRangePicker label="Large" size="lg" value={{ start: "2026-03-09", end: "2026-03-20" }} />
    <DateRangePicker label="Always a sheet" presentation="sheet" {presets} today="2026-03-18" />
  </div>
</Tile>

<Tile
  title="In a form"
  description="Each end is submitted under a name of its own, as YYYY-MM-DD, and in order."
>
  <form class="grid max-w-md gap-4" data-test="form" onsubmit={submit}>
    <DateRangePicker
      label="Leave"
      startName="from"
      endName="to"
      defaultValue={{ start: "2026-07-06", end: "2026-07-24" }}
      required
    />
    <div class="flex gap-2">
      <Button type="submit" variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
    <output class="text-ui-sm text-ui-muted" data-test="submitted">
      {submitted || "nothing submitted"}
    </output>
  </form>
</Tile>
