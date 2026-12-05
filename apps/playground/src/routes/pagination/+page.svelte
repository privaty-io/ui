<script lang="ts">
  import { Pagination, type Size, Switch, Tile } from "@privaty/ui";
  import { page as route } from "$app/state";

  const sizes: Size[] = ["sm", "md", "lg"];
  const total = 312;

  let page = $state(1);
  let rows = $state(1);
  let pageSize = $state(25);
  let wide = $state(9);
  let loaded = $state(3);
  let loading = $state(false);
  let narrow = $state(1);
  let narrowEnds = $state(true);
  let events = $state<string[]>([]);

  const linked = $derived(Number(route.url.searchParams.get("page") ?? 1));
  const first = $derived((rows - 1) * pageSize + 1);
  const last = $derived(Math.min(total, rows * pageSize));

  const note = (what: string): void => {
    events = [what, ...events].slice(0, 5);
  };

  function load(next: number): void {
    loading = true;
    setTimeout(() => {
      loaded = next;
      loading = false;
    }, 700);
  }
</script>

<h1 class="sr-only">Pagination</h1>

<Tile
  title="Pages"
  description="Previous, next and the pages near the current one. There are as many slots wherever the current page is, so the controls stay under the pointer."
>
  <div data-test="pages">
    <Pagination bind:page pageCount={20} />
  </div>
  <p class="mt-3 text-ui-sm text-ui-muted" data-test="pages-state">Page {page} of 20</p>
</Tile>

<Tile
  title="From a row total, with a choice of page size"
  description="The page count follows from the rows. A new size keeps the first row of the page that was shown on screen."
>
  <div data-test="rows">
    <Pagination
      bind:page={rows}
      bind:pageSize
      {total}
      pageSizeOptions={[10, 25, 50, 100]}
      firstLast
      onpagechange={(next) => {
        note(`page ${String(next)}`);
      }}
      onpagesizechange={(next) => {
        note(`size ${String(next)}`);
      }}
    />
  </div>
  <p class="mt-3 text-ui-sm text-ui-muted" data-test="rows-state">
    Rows {first}&ndash;{last} of {total}, page {rows}, {pageSize} a page
  </p>
  <p class="text-ui-sm text-ui-muted" data-test="rows-log">
    {events.join(" · ") || "nothing changed yet"}
  </p>
</Tile>

<Tile
  title="More numbers, few pages, one page"
  description="siblings and boundaries say how many numbers stand around the current page and at the ends."
>
  <div class="grid gap-3" data-test="shapes">
    <Pagination bind:page={wide} pageCount={40} siblings={2} boundaries={2} aria-label="Wide" />
    <Pagination page={2} pageCount={5} aria-label="Few" />
    <Pagination pageCount={1} aria-label="One" />
    <Pagination page={1234} pageCount={2500} aria-label="Many" />
  </div>
</Tile>

<Tile title="Sizes" description="As tall as a button of the same size.">
  <div class="grid gap-3" data-test="sizes">
    {#each sizes as size (size)}
      <Pagination page={4} pageCount={12} {size} aria-label="Size {size}" />
    {/each}
  </div>
</Tile>

<Tile
  title="Pages that are links"
  description="With href every control is a link, and the address is the state: open one in a new tab, or copy it."
>
  <div data-test="links">
    <Pagination
      page={linked}
      pageCount={12}
      firstLast
      href={(target) => `?page=${String(target)}`}
    />
  </div>
  <p class="mt-3 text-ui-sm text-ui-muted" data-test="links-state">
    The address says page {linked}
  </p>
</Tile>

<Tile
  title="While a page loads"
  description="disabled makes every control unavailable for the moment, and focus stays on the one that was pressed."
>
  <div data-test="loading">
    <Pagination page={loaded} pageCount={9} disabled={loading} onpagechange={load} />
  </div>
  <p class="mt-3 text-ui-sm text-ui-muted" data-test="loading-state">
    {loading ? "Loading…" : `Showing page ${String(loaded)}`}
  </p>
</Tile>

<Tile
  title="In a narrow box"
  description="The form follows the width of its own box, not the screen: drag the corner. When the numbers do not fit, a text stands in their place."
>
  <Switch bind:checked={narrowEnds} label="First and last" />
  <div
    class="mt-3 max-w-full resize-x overflow-auto rounded-ui-control border-ui border-dashed border-ui-line p-2"
    style:width="17rem"
    data-test="narrow"
  >
    <Pagination
      bind:page={narrow}
      {total}
      pageSizeOptions={[25, 50]}
      firstLast={narrowEnds}
      aria-label="Narrow"
    />
  </div>
</Tile>
