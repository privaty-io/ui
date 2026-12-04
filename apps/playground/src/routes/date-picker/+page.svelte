<script lang="ts">
  import {
    Button,
    DatePicker,
    DateRangePicker,
    Dialog,
    Tile,
    TimePicker,
    type DateInputDetail,
  } from "@privaty/ui";
  import ConfigRegion from "#lib/ConfigRegion.svelte";

  const locales = ["da", "en-US", "de"];

  let date = $state<string | null>(null);
  let open = $state<boolean>();
  let month = $state<string>();
  let everywhere = $state<string | null>("2026-11-22");
  let start = $state<string | null>(null);
  let startError = $state<string>();
  let several = $state<string | null>(null);
  let kept = $state<string | null>("2026-03-07");
  let events = $state<string[]>([]);
  let submitted = $state("");
  let booked = $state<string | null>(null);
  let at = $state<string | null>(null);

  function log(kind: string, value: string | null, detail?: DateInputDetail): void {
    const flags = Object.entries(detail ?? {})
      .filter(([, on]) => on)
      .map(([name]) => name);
    events = [
      `${kind} ${String(value)}${flags.length > 0 ? ` (${flags.join(", ")})` : ""}`,
      ...events,
    ];
    events = events.slice(0, 4);
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    submitted = JSON.stringify([...new FormData(event.currentTarget)]);
  }

  const weekend = (day: string): boolean =>
    [0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay());
</script>

<h1 class="sr-only">DatePicker</h1>

<Tile
  title="A date, typed or picked"
  description="The field is typed into as a DateInput is. The button at its end opens a calendar, and so does Alt+ArrowDown in the field. A pick writes the date, closes the calendar and returns to the field."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <div data-test="date">
      <DatePicker
        label="Invoice date"
        description="The day the invoice was written."
        bind:value={date}
        bind:open
        bind:visibleMonth={month}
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
      <span data-test="value">value: {String(date)}</span>
      <span data-test="state">open: {String(open)} · month: {String(month)}</span>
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
            date = null;
          }}>Set to nothing</Button
        >
      </div>
    </div>
  </div>
</Tile>

<Tile
  title="As the locale writes it"
  description="The segments, the names of the months and the first day of the week come from the locale."
>
  <div class="grid gap-4 sm:grid-cols-3" data-test="locales">
    {#each locales as locale (locale)}
      <ConfigRegion config={{ locale }}>
        <DatePicker label={locale} bind:value={everywhere} />
      </ConfigRegion>
    {/each}
  </div>
</Tile>

<Tile
  title="Bounds"
  description="The calendar does not offer what the bounds rule out. Typed, such a date is kept and reported."
>
  <div class="grid gap-4 sm:grid-cols-2" data-test="bounds">
    <DatePicker
      label="Start"
      description="A weekday from 10 March 2026 to the end of April."
      bind:value={start}
      min="2026-03-10"
      max="2026-04-30"
      today="2026-03-18"
      isDateDisabled={weekend}
      error={startError}
      onvaluecommit={(_, { incomplete, unavailable }) => {
        startError = incomplete
          ? "Enter a full date"
          : unavailable
            ? "Not a day that can be chosen"
            : undefined;
      }}
    />
    <span class="text-ui-sm text-ui-muted" data-test="start">value: {String(start)}</span>
  </div>
</Tile>

<Tile
  title="A footer"
  description="A Today action, week numbers, and a calendar that stays open after a pick, with a Done button to close it."
>
  <div class="grid gap-4 sm:grid-cols-2" data-test="footer">
    <DatePicker label="With Today" todayButton weekNumbers />
    <DatePicker label="Stays open" bind:value={several} closeOnSelect={false} todayButton>
      {#snippet footer({ close })}
        <Button size="sm" variant="primary" class="ms-auto" onclick={close}>Done</Button>
      {/snippet}
    </DatePicker>
  </div>
</Tile>

<Tile title="Label placement, states and sizes">
  <div class="grid gap-4 sm:grid-cols-3" data-test="states">
    <DatePicker label="Floating" labelPlacement="floating" />
    <DatePicker label="At the start" labelPlacement="start" />
    <DatePicker label="Required" required />
    <DatePicker label="Disabled" value="2026-03-07" disabled />
    <DatePicker label="Read-only" bind:value={kept} readonly />
    <DatePicker label="Invalid" value="2026-03-07" error="Too early." />
    <DatePicker label="Small" size="sm" value="2026-03-07" />
    <DatePicker label="Large" size="lg" value="2026-03-07" />
    <DatePicker label="Always a sheet" presentation="sheet" value="2026-03-07" todayButton />
  </div>
</Tile>

<Tile
  title="In a form"
  description="A hidden input submits the date as YYYY-MM-DD. Nothing in the calendar takes part in the form."
>
  <form class="grid max-w-sm gap-4" data-test="form" onsubmit={submit}>
    <DatePicker label="Born" name="born" defaultValue="1990-05-17" required />
    <DatePicker label="Valid until" name="until" />
    <div class="flex gap-2">
      <Button type="submit" variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
    <output class="text-ui-sm text-ui-muted" data-test="submitted">
      {submitted || "nothing submitted"}
    </output>
  </form>
</Tile>

<Tile
  title="In a dialog"
  description="A popup opened from a dialog stands over it. Escape closes the popup first, and the dialog with the next press."
>
  <div class="flex flex-wrap items-center gap-4" data-test="dialog">
    <Dialog title="Book a room" description="Pick a day and a time.">
      {#snippet trigger({ props })}
        <Button {...props}>Book a room</Button>
      {/snippet}
      <div class="grid gap-4">
        <DatePicker label="Day" bind:value={booked} todayButton />
        <TimePicker label="From" bind:value={at} hourCycle={24} />
        <DateRangePicker label="Or several days" months={1} />
      </div>
    </Dialog>
    <span class="text-ui-sm text-ui-muted" data-test="booked">{String(booked)} at {String(at)}</span
    >
  </div>
</Tile>
