<script lang="ts">
  import "../testing/tailwind.fixture.css";
  import { Button, Tile } from "@privaty/ui";
  import Probe from "../nav/probe.fixture.svelte";
  import Header from "./header.svelte";
  import type { HeaderPage } from "./header.fixture.js";

  const {
    width = "60rem",
    title = "Fromage HQ",
    description,
    homeHref,
    themeToggle,
    leading = false,
    brand,
    content,
    actions = false,
    role,
    label,
    density = "comfortable",
  }: HeaderPage = $props();
</script>

{#snippet lead()}<Button data-test="lead">Menu</Button>{/snippet}
{#snippet logo()}
  <svg data-test="logo" aria-label={brand === "named" ? "Fromage HQ" : undefined} class="size-6">
    <rect width="24" height="24" />
  </svg>
{/snippet}
{#snippet end()}<Button data-test="act">Export</Button>{/snippet}

<div style:width class="p-2" data-ui-density={density} data-test="box">
  <Header
    {title}
    {description}
    {homeHref}
    {themeToggle}
    leading={leading ? lead : undefined}
    brand={brand === undefined ? undefined : logo}
    actions={actions ? end : undefined}
    {role}
    aria-label={label}
  >
    {#if content !== undefined}
      <div style:width={content} data-test="middle">
        <Button data-test="mid">Search</Button><Probe />
      </div>
    {/if}
  </Header>
  <!-- What a header is as tall as: a tile that holds one control. -->
  <Tile data-test="tile"><Button>One control</Button></Tile>
</div>
