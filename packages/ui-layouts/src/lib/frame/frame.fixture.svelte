<script lang="ts">
  import "../testing/tailwind.fixture.css";
  import CenteredPage from "../centered-page/centered-page.svelte";
  import Footer from "../footer/footer.svelte";
  import Header from "../header/header.svelte";
  import Probe from "../nav/probe.fixture.svelte";
  import Page from "../page/page.svelte";
  import Frame from "./frame.svelte";
  import type { FramePage } from "./frame.fixture.js";

  const {
    currentPath,
    mainId,
    skipLink,
    frameClass,
    box,
    scaffold = "page",
    scroll,
    lines = 3,
    wrapped = false,
    mark,
  }: FramePage = $props();

  let ref = $state<HTMLDivElement | null>();

  export function element(): HTMLDivElement | null | undefined {
    return ref;
  }
</script>

{#snippet text()}
  {#each { length: lines }, index (index)}
    <p class="h-10">Line {index + 1}</p>
  {/each}
{/snippet}

{#snippet content()}
  {#if scaffold === "page" || scaffold === "two"}
    <Page {scroll}>{@render text()}</Page>
  {/if}
  {#if scaffold === "centered" || scaffold === "two"}
    <CenteredPage title="Sign in">{@render text()}</CenteredPage>
  {/if}
  {#if scaffold === "none"}
    <p data-test="loose">No scaffold here.</p>
  {/if}
{/snippet}

<!-- The page of a test has a margin of the browser's, which is no part of what is measured. -->
<div class={["fixed inset-0 overflow-auto", box]} data-test="box">
  <Frame {currentPath} {mainId} {skipLink} class={frameClass} bind:ref data-mark={mark}>
    <Header title="Fromage HQ"><Probe /></Header>
    {#if wrapped}
      <div class="contents" data-test="wrapper">{@render content()}</div>
    {:else}
      {@render content()}
    {/if}
    <Footer>Fromage HQ</Footer>
  </Frame>
</div>
