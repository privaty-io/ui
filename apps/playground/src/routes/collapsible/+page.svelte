<script lang="ts">
  import { Button, Collapsible, Switch, TextInput, Tile } from "@privaty/ui";

  let open = $state(false);
  let filters = $state(false);
  let locked = $state(true);
  let refused = $state(true);
  let lines = $state(2);
  let events = $state<string[]>([]);
  let submitted = $state("");

  function log(line: string): void {
    events = [line, ...events].slice(0, 4);
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    submitted = JSON.stringify([...new FormData(event.currentTarget)]);
  }
</script>

<h1 class="sr-only">Collapsible</h1>

<Tile
  title="A section that opens in place"
  description="The trigger is a row with a chevron and a title. The content pushes what follows down, and its height runs between nothing and what it needs. Closing with focus inside moves focus to the trigger."
>
  <Collapsible
    title="Advanced options"
    bind:open
    onopenchange={(next, { reason }) => {
      log(`${next ? "open" : "close"} by ${reason}`);
    }}
  >
    <div class="grid gap-3 sm:grid-cols-2">
      <TextInput label="Reference" />
      <Switch label="Notify the customer" />
    </div>
  </Collapsible>
  <p class="mt-3" data-test="after">What follows the section.</p>
  <div class="mt-3 flex flex-wrap items-center gap-3 text-ui-sm text-ui-muted">
    <Button
      size="sm"
      onclick={() => {
        open = !open;
      }}>Toggle from outside</Button
    >
    <span data-test="value">open: {open}</span>
    <span data-test="log">{events.join(" · ") || "nothing yet"}</span>
  </div>
</Tile>

<Tile
  title="Open from the start"
  description="A section that is open as the page loads is written open by the server, and does not move as the page comes alive."
>
  <Collapsible title="Delivery" open>
    <p>Delivered to the door, between eight and four.</p>
  </Collapsible>
</Tile>

<Tile
  title="Content that stays"
  description="With keepMounted the content is in the page while closed, hidden. What was typed is still there, and a form submits it."
>
  <form class="grid gap-3" onsubmit={submit}>
    <Collapsible title="Filters" bind:open={filters} keepMounted>
      <TextInput label="City" name="city" />
    </Collapsible>
    <div class="flex items-center gap-3">
      <Button type="submit" variant="primary">Submit</Button>
      <span class="text-ui-sm text-ui-muted" data-test="submitted">{submitted}</span>
    </div>
  </form>
</Tile>

<Tile
  title="Content that grows"
  description="The height is held only while it moves. Content that grows while the section is open is not cut off."
>
  <Collapsible title="Log" open>
    <div data-test="lines">
      {#each { length: lines }, index (index)}
        <p>Line {index + 1}</p>
      {/each}
    </div>
    <Button
      size="sm"
      class="mt-2"
      onclick={() => {
        lines += 3;
      }}>Three more lines</Button
    >
  </Collapsible>
</Tile>

<Tile
  title="A trigger of your own"
  description="A trigger snippet takes the place of the row, with no wrapper. Here it is a button in a heading, which puts the section in the page's outline."
>
  <Collapsible>
    {#snippet trigger({ props, open: shown })}
      <h3>
        <Button {...props} variant="text">{shown ? "Hide" : "Show"} stack trace</Button>
      </h3>
    {/snippet}
    <pre class="text-ui-sm">TypeError: order is undefined
  at total (orders.ts:42)
  at render (page.svelte:17)</pre>
  </Collapsible>
</Tile>

<Tile
  title="Disabled, and refused"
  description="A disabled trigger takes no focus and no press, and the section stays as it is: open content can still be used. A page can also refuse a change through its binding."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <div>
      <Collapsible title="Billing" disabled={locked} open>
        <TextInput label="Invoice email" />
      </Collapsible>
      <Button
        size="sm"
        class="mt-3"
        onclick={() => {
          locked = !locked;
        }}>{locked ? "Enable" : "Disable"} the trigger</Button
      >
    </div>
    <div>
      <Collapsible
        title="Stays open"
        bind:open={
          () => refused,
          (next) => {
            if (next) refused = true;
          }
        }
      >
        <p>The page does not take the close.</p>
      </Collapsible>
    </div>
  </div>
</Tile>

<Tile title="Right to left" description="The chevron points the other way while closed.">
  <div dir="rtl" data-test="rtl">
    <Collapsible title="More">
      <p>Content.</p>
    </Collapsible>
  </div>
</Tile>
