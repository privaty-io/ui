<script lang="ts">
  import { Link, Tile } from "@privaty/ui";
  import { pages } from "#lib/pages.js";
</script>

<Tile title="Privaty UI playground" headingLevel={1}>
  <p class="text-ui-muted">
    One page per piece of the library as it is built. Switch theme and density in the header; every
    page follows.
  </p>
  <div class="mt-3 grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-4">
    {#each pages as { group, items } (group)}
      <div>
        <h2 class="text-ui-xs text-ui-subtle">{group}</h2>
        <ul>
          {#each items as [href, name] (href)}
            <li><Link {href}>{name}</Link></li>
          {/each}
        </ul>
      </div>
    {/each}
  </div>
</Tile>
