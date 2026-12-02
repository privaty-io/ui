<script lang="ts">
  import { Button, Progress, type ProgressTone, type Size, Tile } from "@privaty/ui";

  const tones: ProgressTone[] = ["neutral", "accent", "info", "positive", "warning", "critical"];
  const sizes: Size[] = ["sm", "md", "lg"];

  let done = $state(4);
  const total = 10;
</script>

<h1 class="sr-only">Progress</h1>

<Tile
  title="Measured"
  description="A label is required: 40 percent of what, is the first thing to know."
>
  <div class="grid max-w-xl gap-4">
    <Progress label="Importing suppliers" value={done} max={total} showValue />
    <Progress
      label="Files"
      value={done}
      max={total}
      showValue
      formatValue={(value, max) => `${value} of ${max} files`}
      tone={done === total ? "positive" : "accent"}
    />
    <div class="flex gap-2">
      <Button size="sm" onclick={() => (done = Math.max(0, done - 1))}>Back</Button>
      <Button size="sm" onclick={() => (done = Math.min(total, done + 1))}>Forward</Button>
    </div>
  </div>
</Tile>

<Tile title="Unknown length" description="No value: a segment moves along the track.">
  <div class="grid max-w-xl gap-4">
    <Progress label="Connecting" />
    <Progress label="Loading page" labelPlacement="hidden" size="sm" />
  </div>
</Tile>

<Tile title="Tones and sizes">
  <div class="grid max-w-xl gap-3">
    {#each tones as tone, index (tone)}
      <Progress label={tone} {tone} value={20 + index * 15} showValue />
    {/each}
    {#each sizes as size (size)}
      <Progress label="Size {size}" {size} value={60} />
    {/each}
  </div>
</Tile>

<Tile title="As a ring" description="The same component and semantics; only the drawing differs.">
  <div class="flex flex-wrap items-end gap-6">
    {#each sizes as size (size)}
      <Progress variant="circle" label="Upload, {size}" {size} value={done} max={total} showValue />
    {/each}
    <Progress variant="circle" label="Hidden label" labelPlacement="hidden" value={75} showValue />
    <Progress variant="circle" label="Syncing" labelPlacement="hidden" />
    <Progress variant="circle" label="Syncing" labelPlacement="hidden" size="sm" />
    <Progress variant="circle" label="Done" labelPlacement="hidden" tone="positive" value={100} />
    <Progress variant="circle" label="Empty" labelPlacement="hidden" value={0} />
  </div>
</Tile>
