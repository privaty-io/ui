<script lang="ts">
  import {
    Canvas,
    type Density,
    Link,
    SkipLink,
    ThemeProvider,
    ThemeToggle,
    Tile,
    Toaster,
  } from "@privaty/ui";
  import type { Snippet } from "svelte";
  import { page } from "$app/state";
  import { pages } from "#lib/pages.js";
  import { toaster } from "#lib/toaster.svelte.js";
  import "../app.css";

  const { children }: { children: Snippet } = $props();

  let density = $state<Density>("comfortable");

  // The pages of the layouts bring a frame of their own: they are the whole screen.
  const framed = $derived(page.url.pathname.startsWith("/layouts"));

  // The page's name, for the tab and for whatever finds a window by its title. A page that
  // is not listed (an order of a list) has the name of the nearest listed page above it.
  const name = $derived.by(() => {
    const path = page.url.pathname;
    const above = pages
      .flatMap(({ items }) => items)
      .filter(([href]) => path === href || path.startsWith(`${href}/`));
    return above.toSorted(([first], [second]) => second.length - first.length).at(0)?.[1];
  });
</script>

<svelte:head>
  <title>{name === undefined ? "Privaty UI" : `${name} - Privaty UI`}</title>
</svelte:head>

<ThemeProvider headScript={PLAYGROUND_CSP === ""} />
<Toaster placement={toaster.placement} maxVisible={toaster.maxVisible} />

{#if framed}
  {@render children()}
{:else}
  {@render shell()}
{/if}

{#snippet shell()}
  <SkipLink />
  <Canvas
    class="min-h-dvh grid-cols-[12rem_minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] max-md:grid-cols-1 max-md:grid-rows-none"
    data-ui-density={density}
  >
    <Tile class="col-span-full flex flex-wrap items-center gap-4 px-3" aria-label="Playground">
      <a href="/" class="font-ui-strong">Privaty UI</a>
      <div class="ml-auto flex flex-wrap items-center gap-3 text-ui-sm">
        <!-- A stand-in until Select exists. -->
        <label class="flex items-center gap-2">
          <span class="text-ui-muted">Density</span>
          <select
            bind:value={density}
            class="h-ui-control-sm rounded-ui-control border-ui border-ui-line-control bg-ui-sunken px-2"
          >
            <option value="comfortable">Comfortable</option>
            <option value="compact">Compact</option>
          </select>
        </label>
        <ThemeToggle />
      </div>
    </Tile>

    <Tile aria-label="Pages" class="self-start max-md:self-auto">
      <nav class="flex flex-col gap-3 max-md:flex-row max-md:flex-wrap">
        {#each pages as { group, items } (group)}
          <div class="flex flex-col">
            <span class="px-2 pb-1 text-ui-xs text-ui-subtle">{group}</span>
            {#each items as [href, name] (href)}
              <Link
                {href}
                variant="ghost"
                size="sm"
                class="justify-start"
                aria-current={page.url.pathname === href ? "page" : undefined}
              >
                {name}
              </Link>
            {/each}
          </div>
        {/each}
      </nav>
    </Tile>

    <main id="main" class="grid min-w-0 content-start gap-ui-gutter">
      {@render children()}
    </main>
  </Canvas>
{/snippet}
