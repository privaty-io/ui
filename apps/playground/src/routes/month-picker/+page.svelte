<script lang="ts">
  import { Button, MonthPicker, Tile, type DateInputDetail } from "@privaty/ui";
  import ConfigRegion from "#lib/ConfigRegion.svelte";

  const locales = ["da", "en-US", "ja"];

  let value = $state<string | null>(null);
  let everywhere = $state<string | null>("2026-03");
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

<h1 class="sr-only">MonthPicker</h1>

<Tile
  title="A month, typed or picked"
  description="The field takes the month and the year. The button at its end, and Alt+ArrowDown in the field, open the popup to pick one."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <div data-test="month">
      <MonthPicker
        label="Reporting month"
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
            value = "2026-09";
          }}>Set to 2026-09</Button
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
        <MonthPicker label={locale} bind:value={everywhere} />
      </ConfigRegion>
    {/each}
    <MonthPicker
      label="From 2026-01 to 2026-09"
      bind:value={bounded}
      min="2026-01"
      max="2026-09"
      today="2026-03-18"
    />
    <MonthPicker label="Floating" labelPlacement="floating" />
    <MonthPicker label="Always a sheet" presentation="sheet" value="2026-03" todayButton />
    <MonthPicker label="Disabled" value="2026-03" disabled />
    <MonthPicker label="Read-only" value="2026-03" readonly />
    <MonthPicker label="Invalid" value="2026-03" error="Not this one." />
  </div>
</Tile>

<Tile title="In a form" description="A hidden input submits the month as it is written: 2026-03.">
  <form class="grid max-w-sm gap-4" data-test="form" onsubmit={submit}>
    <MonthPicker label="Period" name="period" defaultValue="2026-03" required />
    <div class="flex gap-2">
      <Button type="submit" variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
    <output class="text-ui-sm text-ui-muted" data-test="submitted">
      {submitted || "nothing submitted"}
    </output>
  </form>
</Tile>
