<script lang="ts">
  import { Button, WeekPicker, Tile, type DateInputDetail } from "@privaty/ui";
  import ConfigRegion from "#lib/ConfigRegion.svelte";

  const locales = ["da", "en-US", "ja"];

  let value = $state<string | null>(null);
  let everywhere = $state<string | null>("2026-W10");
  let bounded = $state<string | null>(null);
  let events = $state<string[]>([]);
  let submitted = $state("");

  function log(kind: string, next: string | null, detail?: DateInputDetail): void {
    const flags = Object.entries(detail ?? {})
      .filter(([, on]) => on)
      .map(([name]) => name);
    events = [
      `${kind} ${String(next)}${flags.length > 0 ? ` (${flags.join(", ")})` : ""}`,
      ...events,
    ];
    events = events.slice(0, 4);
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    submitted = JSON.stringify([...new FormData(event.currentTarget)]);
  }
</script>

<h1 class="sr-only">WeekPicker</h1>

<Tile
  title="A week, typed or picked"
  description="The field takes the week and the year. The button at its end, and Alt+ArrowDown in the field, open the popup to pick one."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <div data-test="week">
      <WeekPicker
        label="Delivery week"
        bind:value
        todayButton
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
      <span data-test="value">value: {String(value)}</span>
      <span data-test="log">{events.join(" · ") || "nothing yet"}</span>
      <div class="flex flex-wrap gap-2">
        <Button
          size="sm"
          onclick={() => {
            value = "2026-W30";
          }}>Set to 2026-W30</Button
        >
        <Button
          size="sm"
          onclick={() => {
            value = null;
          }}>Set to nothing</Button
        >
      </div>
    </div>
  </div>
</Tile>

<Tile title="Locales, bounds and states">
  <div class="grid gap-4 sm:grid-cols-3" data-test="more">
    {#each locales as locale (locale)}
      <ConfigRegion config={{ locale }}>
        <WeekPicker label={locale} bind:value={everywhere} />
      </ConfigRegion>
    {/each}
    <WeekPicker
      label="From 2026-W05 to 2026-W30"
      bind:value={bounded}
      min="2026-W05"
      max="2026-W30"
      today="2026-03-18"
    />
    <WeekPicker label="Floating" labelPlacement="floating" />
    <WeekPicker label="Always a sheet" presentation="sheet" value="2026-W10" todayButton />
    <WeekPicker label="Disabled" value="2026-W10" disabled />
    <WeekPicker label="Read-only" value="2026-W10" readonly />
    <WeekPicker label="Invalid" value="2026-W10" error="Not this one." />
  </div>
</Tile>

<Tile title="In a form" description="A hidden input submits the week as it is written: 2026-W10.">
  <form class="grid max-w-sm gap-4" data-test="form" onsubmit={submit}>
    <WeekPicker label="Period" name="period" defaultValue="2026-W10" required />
    <div class="flex gap-2">
      <Button type="submit" variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
    <output class="text-ui-sm text-ui-muted" data-test="submitted">
      {submitted || "nothing submitted"}
    </output>
  </form>
</Tile>
