<script lang="ts">
  import { type Size, Tag, Tile } from "@privaty/ui";
  import Filter from "@lucide/svelte/icons/filter";

  const sizes: Size[] = ["sm", "md", "lg"];

  let countries = $state(["Denmark", "Sweden", "Norway", "Finland", "Iceland"]);
  let pressed = $state(0);
</script>

<h1 class="sr-only">Tag</h1>

<Tile title="Plain" description="A token of the user's data. Its size follows density.">
  <div class="flex flex-wrap items-center gap-2">
    <Tag>Denmark</Tag>
    <Tag icon={Filter}>Status: open</Tag>
    <Tag disabled>Disabled</Tag>
    {#each sizes as size (size)}
      <Tag {size}>{size}</Tag>
    {/each}
  </div>
</Tile>

<Tile
  title="Removable"
  description="Passing onremove renders the remove button. The tag does not remove itself: the list does."
>
  <ul class="flex flex-wrap gap-1">
    {#each countries as country (country)}
      <li>
        <Tag onremove={() => (countries = countries.filter((other) => other !== country))}>
          {country}
        </Tag>
      </li>
    {/each}
    <li><Tag disabled onremove={() => undefined}>Locked</Tag></li>
  </ul>
</Tile>

<Tile
  title="Pressable"
  description="With onclick or href the label is a button or a link, and the remove button sits beside it."
>
  <div class="flex flex-wrap items-center gap-2">
    <Tag icon={Filter} onclick={() => (pressed += 1)} onremove={() => undefined}>
      Country: Denmark
    </Tag>
    <Tag href="/badge">Goes to Badge</Tag>
    <span class="text-ui-sm text-ui-muted">Pressed {pressed} times</span>
  </div>
</Tile>

<Tile title="Long text and color" description="Cut off at --ui-tag-max-width; recolored per tag.">
  <div class="flex flex-wrap items-center gap-2">
    <Tag style="--ui-tag-max-width: 12rem" onremove={() => undefined}>
      A very long label that cannot fit in the room it has
    </Tag>
    <Tag style="--ui-tag-background: oklch(90% 0.06 150); --ui-tag-text: oklch(30% 0.1 150)">
      Category
    </Tag>
  </div>
</Tile>
