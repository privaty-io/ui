<script lang="ts">
  import { Button, TimePicker, Tile, type TimeInputDetail } from "@privaty/ui";
  import ConfigRegion from "#lib/ConfigRegion.svelte";

  let meeting = $state<string | null>(null);
  let exact = $state<string | null>("14:10");
  let events = $state<string[]>([]);
  let submitted = $state("");

  function log(kind: string, value: unknown, detail?: TimeInputDetail): void {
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
</script>

<h1 class="sr-only">TimePicker</h1>

<Tile
  title="A time, typed or chosen"
  description="The field is a TimeInput. The clock button, or Alt and the down arrow, opens a list of times; focus is on its rows, and typing 14 goes to 14:00."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <div data-test="time">
      <ConfigRegion config={{ locale: "en-GB" }}>
        <TimePicker
          label="Meeting"
          description="Every half hour."
          bind:value={meeting}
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
      </ConfigRegion>
    </div>
    <div class="grid content-start gap-3 text-ui-sm text-ui-muted">
      <span data-test="value">value: {JSON.stringify(meeting)}</span>
      <span data-test="log">{events.join(" · ") || "nothing yet"}</span>
      <div class="flex flex-wrap gap-2">
        <Button
          size="sm"
          onclick={() => {
            meeting = "09:30";
          }}>Set to 09:30</Button
        >
        <Button
          size="sm"
          onclick={() => {
            meeting = null;
          }}>Set to nothing</Button
        >
      </div>
    </div>
  </div>
</Tile>

<Tile
  title="Steps, bounds and hour cycles"
  description="The list runs from min to max, counted from min. A max that is earlier than min is on the next day. A value that is off the step selects nothing, and the list opens on the time nearest to it."
>
  <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-test="more">
    <TimePicker label="Every 15 minutes, 12 hours" step={15} hourCycle={12} />
    <TimePicker label="Office hours" min="08:00" max="17:00" step={60} hourCycle={24} />
    <TimePicker label="Night shift" min="22:00" max="06:00" step={60} hourCycle={24} />
    <TimePicker label="Off the step" bind:value={exact} hourCycle={24} />
    <TimePicker label="With seconds" granularity="second" hourCycle={24} value="09:00:00" />
    <ConfigRegion config={{ locale: "ar-EG" }}>
      <TimePicker label="ar-EG" value="14:30" />
    </ConfigRegion>
  </div>
</Tile>

<Tile title="Label placement, states and sizes">
  <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-test="states">
    <TimePicker label="Floating" labelPlacement="floating" />
    <TimePicker label="At the start" labelPlacement="start" />
    <TimePicker label="Disabled" value="09:30" disabled />
    <TimePicker label="Read-only" value="09:30" readonly />
    <TimePicker label="Invalid" value="09:30" error="Too early." />
    <TimePicker label="Required" required />
    <TimePicker label="Small" size="sm" value="09:30" />
    <TimePicker label="Large" size="lg" value="09:30" />
    <TimePicker label="Always a sheet" presentation="sheet" value="09:30" />
  </div>
</Tile>

<Tile title="In a form" description="One hidden input submits the time as HH:mm.">
  <form class="grid max-w-xs gap-4" data-test="form" onsubmit={submit}>
    <TimePicker label="Pick-up" name="pickup" defaultValue="16:00" required />
    <div class="flex gap-2">
      <Button type="submit" variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
    <output class="text-ui-sm text-ui-muted" data-test="submitted">
      {submitted || "nothing submitted"}
    </output>
  </form>
</Tile>
