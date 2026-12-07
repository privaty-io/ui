<script lang="ts">
  import { Button, formatNumber, NumberInput, type Size, Tile } from "@privaty/ui";
  import Package from "@lucide/svelte/icons/package";
  import ConfigRegion from "#lib/ConfigRegion.svelte";

  const sizes: Size[] = ["sm", "md", "lg"];
  const locales = ["da", "en-US", "de", "fr", "en-IN"];

  let quantity = $state<number | null>(12);
  let events = $state<string[]>([]);
  let amount = $state<number | null>(1234.5);
  let share = $state<number | null>(0.125);
  let everywhere = $state<number | null>(1234567.89);
  let submitted = $state("");

  function log(line: string): void {
    events = [line, ...events].slice(0, 6);
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    submitted = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)));
  }
</script>

<h1 class="sr-only">NumberInput</h1>

<Tile
  title="Typing and stepping"
  description="The text is yours while you type; the value follows it. On Enter or blur it is clamped to 0 to 100 and written by the format again. Arrow keys and the buttons step by 1, PageUp and PageDown by 10, and a held button repeats."
>
  <div class="grid gap-3 sm:max-w-sm">
    <NumberInput
      label="Quantity"
      min={0}
      max={100}
      bind:value={quantity}
      onvaluechange={(value, { reason }) => log(`change ${value} (${reason})`)}
      onvaluecommit={(value, { reason }) => log(`commit ${value} (${reason})`)}
    />
    <p class="text-ui-sm text-ui-muted">Value: {quantity === null ? "null" : quantity}</p>
    <ol class="text-ui-xs text-ui-muted">
      {#each events as line, index (index)}
        <li>{line}</li>
      {/each}
    </ol>
  </div>
</Tile>

<Tile
  title="Formats"
  description="formatOptions decides how the number is written and read: fraction digits, percent, currency. A percentage is held as its fraction: a field that shows 12.5 % holds 0.125."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <NumberInput
      label="Amount"
      formatOptions={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
      step={0.5}
      bind:value={amount}
      description="Value: {amount}"
    />
    <NumberInput
      label="Price"
      formatOptions={{ style: "currency", currency: "DKK" }}
      value={1250}
      min={0}
    />
    <NumberInput
      label="Share"
      formatOptions={{ style: "percent", maximumFractionDigits: 1 }}
      step={0.005}
      min={0}
      max={1}
      bind:value={share}
      description="Value: {share}"
    />
    <NumberInput label="Whole numbers" formatOptions={{ maximumFractionDigits: 0 }} value={7} />
    <NumberInput label="Step 0.1" step={0.1} value={0.2} />
    <NumberInput label="Step 5 from 3" step={5} min={3} value={12} />
  </div>
</Tile>

<Tile
  title="Locales"
  description="The same value under five locales. Each field reads what its locale writes, and a single period or comma typed as the decimal separator is understood in all of them."
>
  <div class="grid gap-4 sm:grid-cols-2">
    {#each locales as locale (locale)}
      <ConfigRegion config={{ locale }}>
        <NumberInput label={locale} bind:value={everywhere} />
      </ConfigRegion>
    {/each}
    <p class="self-end text-ui-sm text-ui-muted">
      formatNumber in en-US: {formatNumber(everywhere, { locale: "en-US" }) || "nothing"}
    </p>
  </div>
</Tile>

<Tile
  title="Icon, leading and trailing"
  description="leading and trailing sit beside the number; trailing comes before the steppers. Without steppers, the arrow keys still step."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <NumberInput label="Stock" icon={Package} value={48} min={0} />
    <NumberInput label="Weight" value={12.5} step={0.5} min={0}>
      {#snippet trailing()}kg{/snippet}
    </NumberInput>
    <NumberInput label="Offset" value={-3}>
      {#snippet leading()}±{/snippet}
    </NumberInput>
    <NumberInput label="Without steppers" value={2026} steppers={false} />
  </div>
</Tile>

<Tile title="Label placement" description="A number field takes every placement, like any field.">
  <div class="grid gap-4 [--ui-field-label-width:7rem] sm:grid-cols-2">
    <NumberInput label="Quantity" labelPlacement="top" value={1} />
    <NumberInput label="Quantity" labelPlacement="start" value={1} />
    <NumberInput label="Quantity" labelPlacement="end" value={1} />
    <NumberInput label="Quantity" labelPlacement="floating" />
    <NumberInput label="Quantity" labelPlacement="floating" value={1} />
    <NumberInput label="Quantity" labelPlacement="hidden" placeholder="Hidden label" />
  </div>
</Tile>

<Tile
  title="States"
  description="Read-only has no steppers and the keys do not step. At a limit, the button that would pass it is dimmed."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <NumberInput label="Disabled" value={12} disabled />
    <NumberInput label="Read-only" value={12} readonly />
    <NumberInput label="Invalid" value={0} error="Order at least one" />
    <NumberInput label="At its maximum" value={10} min={0} max={10} />
    <NumberInput label="Required" required description="Empty is null, not zero" />
  </div>
</Tile>

<Tile title="Sizes" description="The same height as a text input and a button of that size.">
  <div class="grid gap-3">
    {#each sizes as size (size)}
      <div class="flex items-end gap-2">
        <NumberInput label="Size {size}" labelPlacement="hidden" value={12} {size} class="flex-1" />
        <NumberInput
          label="Size {size}"
          labelPlacement="floating"
          value={12}
          {size}
          class="flex-1"
        />
        <Button {size}>Add</Button>
      </div>
    {/each}
  </div>
</Tile>

<Tile
  title="In a form"
  description="With a name, a hidden input submits the plain number, whatever the locale shows. Reset returns to the default."
>
  <form class="grid gap-3 sm:max-w-sm" onsubmit={submit}>
    <NumberInput
      label="Amount"
      name="amount"
      defaultValue={1250.5}
      value={1250.5}
      formatOptions={{ style: "currency", currency: "DKK" }}
    />
    <NumberInput label="Quantity" name="quantity" min={1} />
    <div class="flex gap-2">
      <Button type="submit" variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
    <p class="text-ui-sm text-ui-muted">Submitted: {submitted || "nothing yet"}</p>
  </form>
</Tile>
