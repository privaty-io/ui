<script lang="ts">
  import "../testing/tailwind.fixture.css";
  import { Button, SkipLink, Tile } from "@privaty/ui";
  import Page from "./page.svelte";
  import type { PagePage } from "./page.fixture.js";

  const {
    box = "h-80 w-[40rem]",
    title,
    description,
    actions = false,
    scroll,
    bare = false,
    layout,
    flush,
    lines = 3,
    button = false,
    style,
    id,
  }: PagePage = $props();
</script>

{#snippet end()}<Button data-test="act">Add item</Button>{/snippet}

<SkipLink href={`#${id ?? "main"}`} data-test="skip" />
<div class={box} {style} data-test="box">
  <Page
    {title}
    {description}
    actions={actions ? end : undefined}
    {scroll}
    {bare}
    {flush}
    {id}
    class={layout}
  >
    {#if bare}
      <Tile data-test="first">Stock</Tile>
      <Tile data-test="second">Orders</Tile>
    {/if}
    {#each { length: lines }, index (index)}
      <p class="h-10" data-test="line">Line {index + 1}</p>
    {/each}
    {#if button}<Button data-test="inside">Inside</Button>{/if}
  </Page>
</div>
