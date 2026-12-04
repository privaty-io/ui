<script lang="ts">
  import { Button, DateInput, Tile, type DateInputDetail } from "@privaty/ui";
  import CalendarDays from "@lucide/svelte/icons/calendar-days";
  import ConfigRegion from "#lib/ConfigRegion.svelte";

  const locales = ["da", "en-US", "en-GB", "de", "sv", "ja"];

  let date = $state<string | null>(null);
  let everywhere = $state<string | null>("2026-11-22");
  let start = $state<string | null>(null);
  let startError = $state<string>();
  let kept = $state<string | null>("2026-03-07");
  let events = $state<string[]>([]);
  let submitted = $state("");

  function log(kind: string, value: string | null, detail: DateInputDetail): void {
    const flags = Object.entries(detail)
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

<h1 class="sr-only">DateInput</h1>

<Tile
  title="A date"
  description="Digits fill a segment and move on when it is full. The arrow keys step a segment and move between them, a separator moves on, Backspace takes a digit off. A date can be pasted whole."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <div data-test="date">
      <DateInput
        label="Invoice date"
        description="The day the invoice was written."
        bind:value={date}
        onvaluechange={(next, detail) => {
          log("change", next, detail);
        }}
        onvaluecommit={(next, detail) => {
          log("commit", next, detail);
        }}
      />
    </div>
    <div class="grid content-start gap-3 text-ui-sm text-ui-muted">
      <span data-test="value">value: {String(date)}</span>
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
  description="The same date under six locales. The order of the segments and what stands between them come from the locale; the value is the same everywhere."
>
  <div class="grid gap-4 sm:grid-cols-3" data-test="locales">
    {#each locales as locale (locale)}
      <ConfigRegion config={{ locale }}>
        <DateInput label={locale} bind:value={everywhere} />
      </ConfigRegion>
    {/each}
  </div>
  <p class="mt-3 text-ui-sm text-ui-muted" data-test="everywhere">value: {String(everywhere)}</p>
</Tile>

<Tile
  title="Label placement, and what stands in the box"
  description="A floating label is always up: the segments show their placeholders, so the box is never empty."
>
  <div class="grid gap-4 sm:grid-cols-2" data-test="placements">
    <DateInput label="On top" icon={CalendarDays} />
    <DateInput label="Floating" labelPlacement="floating" />
    <DateInput label="At the start" labelPlacement="start" />
    <DateInput label="Hidden" labelPlacement="hidden" />
    <DateInput label="With leading text" labelPlacement="floating">
      {#snippet leading()}From{/snippet}
    </DateInput>
    <DateInput label="With trailing text" value="2026-03-07">
      {#snippet trailing()}CET{/snippet}
    </DateInput>
  </div>
</Tile>

<Tile
  title="Bounds"
  description="Bounds do not stop the typing. A date they rule out is kept and reported, and whoever validates turns the report into a message: here, when the field is left."
>
  <div class="grid gap-4 sm:grid-cols-2" data-test="bounds">
    <DateInput
      label="Start"
      description="A weekday from 10 March 2026."
      bind:value={start}
      min="2026-03-10"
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

<Tile title="States and sizes">
  <div class="grid gap-4 sm:grid-cols-3" data-test="states">
    <DateInput label="Disabled" value="2026-03-07" disabled />
    <DateInput label="Read-only" bind:value={kept} readonly />
    <DateInput label="Invalid" value="2026-03-07" error="Too early." />
    <DateInput label="Required" required />
    <DateInput label="Small" size="sm" value="2026-03-07" />
    <DateInput label="Large" size="lg" value="2026-03-07" />
  </div>
</Tile>

<Tile
  title="In a form"
  description="With a name, a hidden input submits the date as YYYY-MM-DD, and nothing for a date that is not complete. Enter in a segment submits the form. Reset returns to the default."
>
  <form class="grid max-w-sm gap-4" data-test="form" onsubmit={submit}>
    <DateInput label="Born" name="born" defaultValue="1990-05-17" required />
    <DateInput label="Valid until" name="until" />
    <div class="flex gap-2">
      <Button type="submit" variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
    <output class="text-ui-sm text-ui-muted" data-test="submitted">
      {submitted || "nothing submitted"}
    </output>
  </form>
</Tile>
