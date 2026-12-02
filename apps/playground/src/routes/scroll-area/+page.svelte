<script lang="ts">
  import { Link, ScrollArea, Tile } from "@privaty/ui";

  const events = Array.from({ length: 40 }, (_, index) => `Event ${index + 1}`);
  const columns = Array.from({ length: 16 }, (_, index) => `Column ${index + 1}`);

  let long = $state(true);
</script>

<h1 class="sr-only">ScrollArea</h1>

<div class="grid gap-ui-gutter md:grid-cols-2">
  <Tile
    title="Plain content"
    description="Overflowing with nothing focusable inside: the area itself is a tab stop, so the keyboard can scroll it."
  >
    <ScrollArea class="max-h-48" aria-label="Activity log">
      <ul>
        {#each events as event (event)}
          <li class="py-1">{event}</li>
        {/each}
      </ul>
    </ScrollArea>
  </Tile>

  <Tile
    title="With edge marks"
    description="A fade on each edge that has content beyond it, none at the ends."
  >
    <ScrollArea class="max-h-48" shadows aria-label="Activity log with edge marks">
      <ul>
        {#each events as event (event)}
          <li class="py-1">{event}</li>
        {/each}
      </ul>
    </ScrollArea>
  </Tile>

  <Tile
    title="Focusable content"
    description="Tabbing through the links scrolls it, so the area is not a tab stop."
  >
    <ScrollArea class="max-h-48">
      <ul>
        {#each events as event (event)}
          <li class="py-1"><Link href="/scroll-area">{event}</Link></li>
        {/each}
      </ul>
    </ScrollArea>
  </Tile>

  <Tile
    title="Not overflowing"
    description="No scrollbar, no marks, no tab stop. No jump when it starts."
  >
    <label class="mb-2 flex items-center gap-2 text-ui-sm">
      <input type="checkbox" bind:checked={long} /> Long content
    </label>
    <ScrollArea class="max-h-32" shadows aria-label="A list that grows">
      <ul>
        {#each events.slice(0, long ? 12 : 2) as event (event)}
          <li class="py-1">{event}</li>
        {/each}
      </ul>
    </ScrollArea>
  </Tile>
</div>

<Tile title="Horizontal" description="A wide table inside a flush tile." flush>
  <ScrollArea orientation="horizontal" shadows aria-label="A wide table">
    <table class="w-max text-ui-sm">
      <thead>
        <tr>
          {#each columns as column (column)}
            <th class="px-3 py-2 text-left font-ui-medium">{column}</th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each [1, 2, 3] as row (row)}
          <tr>
            {#each columns as column (column)}
              <td class="border-t-ui border-ui-line px-3 py-2 whitespace-nowrap">Row {row}</td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </ScrollArea>
</Tile>

<Tile title="Both ways">
  <ScrollArea orientation="both" shadows class="h-48" aria-label="A large surface">
    <div
      class="h-[40rem] w-[80rem] bg-[repeating-linear-gradient(45deg,transparent_0_1rem,var(--ui-hover)_1rem_2rem)]"
    ></div>
  </ScrollArea>
</Tile>
