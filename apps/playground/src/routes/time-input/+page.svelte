<script lang="ts">
  import { Button, Tile, TimeInput, type TimeInputDetail } from "@privaty/ui";
  import Clock from "@lucide/svelte/icons/clock";
  import ConfigRegion from "#lib/ConfigRegion.svelte";

  const locales = ["da", "en-US", "en-GB", "de", "ja", "ko"];

  let time = $state<string | null>(null);
  let everywhere = $state<string | null>("15:45");
  let precise = $state<string | null>("09:05:30");
  let shift = $state<string | null>("23:30");
  let kept = $state<string | null>("08:15");
  let events = $state<string[]>([]);
  let submitted = $state("");

  function log(kind: string, value: string | null, detail: TimeInputDetail): void {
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
</script>

<h1 class="sr-only">TimeInput</h1>

<Tile
  title="A time"
  description="Digits fill a segment and move on when it is full. The arrow keys step a segment, without carrying into the next. With a day period, A and P set it, and the arrows switch it."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <div class="grid gap-4" data-test="time">
      <TimeInput
        label="Opens at"
        description="On twelve hours, with a day period."
        hourCycle={12}
        bind:value={time}
        onvaluechange={(next, detail) => {
          log("change", next, detail);
        }}
        onvaluecommit={(next, detail) => {
          log("commit", next, detail);
        }}
      />
      <TimeInput label="The same, on 24 hours" hourCycle={24} bind:value={time} />
    </div>
    <div class="grid content-start gap-3 text-ui-sm text-ui-muted">
      <span data-test="value">value: {String(time)}</span>
      <span data-test="log">{events.join(" · ") || "nothing yet"}</span>
      <div class="flex flex-wrap gap-2">
        <Button
          size="sm"
          onclick={() => {
            time = "00:00";
          }}>Set to midnight</Button
        >
        <Button
          size="sm"
          onclick={() => {
            time = null;
          }}>Set to nothing</Button
        >
      </div>
    </div>
  </div>
</Tile>

<Tile
  title="As the locale writes it"
  description="The same time under six locales: on 12 or 24 hours, and with the day period where the locale puts it."
>
  <div class="grid gap-4 sm:grid-cols-3" data-test="locales">
    {#each locales as locale (locale)}
      <ConfigRegion config={{ locale }}>
        <TimeInput label={locale} bind:value={everywhere} />
      </ConfigRegion>
    {/each}
  </div>
  <p class="mt-3 text-ui-sm text-ui-muted" data-test="everywhere">value: {String(everywhere)}</p>
</Tile>

<Tile
  title="Seconds, steps and bounds"
  description="With seconds the value is written HH:mm:ss. A step moves the minute to the next multiple of it. A minimum after the maximum is a span over midnight."
>
  <div class="grid gap-4 sm:grid-cols-3" data-test="options">
    <div class="grid content-start gap-2">
      <TimeInput label="With seconds" granularity="second" hourCycle={24} bind:value={precise} />
      <span class="text-ui-sm text-ui-muted" data-test="precise">value: {String(precise)}</span>
    </div>
    <TimeInput label="In quarters" step={15} hourCycle={24} value="10:07" />
    <div class="grid content-start gap-2">
      <TimeInput
        label="Night shift"
        description="From 22:00 to 06:00."
        hourCycle={24}
        min="22:00"
        max="06:00"
        bind:value={shift}
      />
      <span class="text-ui-sm text-ui-muted" data-test="shift">value: {String(shift)}</span>
    </div>
  </div>
</Tile>

<Tile title="Label placement, states and sizes">
  <div class="grid gap-4 sm:grid-cols-3" data-test="states">
    <TimeInput label="Floating" labelPlacement="floating" icon={Clock} />
    <TimeInput label="At the start" labelPlacement="start" />
    <TimeInput label="Disabled" value="08:15" disabled />
    <TimeInput label="Read-only" bind:value={kept} readonly />
    <TimeInput label="Invalid" value="08:15" error="Too early." />
    <TimeInput label="Required" required />
    <TimeInput label="Small" size="sm" value="08:15" />
    <TimeInput label="Large" size="lg" value="08:15" />
  </div>
</Tile>

<Tile
  title="In a form"
  description="With a name, a hidden input submits the time as HH:mm, and nothing for a time that is not complete. Reset returns to the default."
>
  <form class="grid max-w-sm gap-4" data-test="form" onsubmit={submit}>
    <TimeInput label="From" name="from" defaultValue="09:00" hourCycle={24} required />
    <TimeInput label="To" name="to" hourCycle={24} />
    <div class="flex gap-2">
      <Button type="submit" variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
    <output class="text-ui-sm text-ui-muted" data-test="submitted">
      {submitted || "nothing submitted"}
    </output>
  </form>
</Tile>
