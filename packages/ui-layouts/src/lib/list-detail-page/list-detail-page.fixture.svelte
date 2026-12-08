<script lang="ts">
  import "../testing/tailwind.fixture.css";
  import { Button, setUiConfig } from "@privaty/ui";
  import { untrack } from "svelte";
  import ListDetailPage from "./list-detail-page.svelte";
  import type { ListDetailPagePage } from "./list-detail-page.fixture.js";

  const {
    config,
    box = "h-96 w-full",
    style,
    open: openGiven,
    listTitle = "Orders",
    titled = false,
    plain = false,
    backHref,
    entries = 3,
    lines = 2,
    custom = false,
    refuse = false,
    onopenchange,
  }: ListDetailPagePage = $props();

  const around = untrack(() => config);
  if (around) setUiConfig(around);

  // What the page writes is held here, from the start as a server needs it, and takes a new
  // value when a test sets one.
  let open = $state(untrack(() => openGiven));
  $effect.pre(() => {
    open = openGiven;
  });
  let chosen = $state(0);
</script>

{#snippet none()}<p data-test="none">Pick an order</p>{/snippet}

<div class={box} {style} data-test="box">
  <ListDetailPage
    bind:open={
      () => open,
      (next) => {
        if (!refuse) open = next;
      }
    }
    listTitle={listTitle ?? undefined}
    detailTitle={titled ? `Order ${chosen}` : undefined}
    {backHref}
    empty={custom ? none : undefined}
    {onopenchange}
  >
    {#snippet list()}
      <div class="flex flex-col">
        {#each { length: entries }, index (index)}
          <Button
            variant="ghost"
            class="h-10 flex-none"
            data-test={`entry-${index}`}
            onclick={() => {
              chosen = index;
              open = true;
            }}
          >
            Order {index}
          </Button>
        {/each}
      </div>
    {/snippet}
    {#snippet detail({ close })}
      <p data-test="chosen">Order {chosen} in full</p>
      {#each { length: lines }, index (index)}
        <p class="h-10" data-test="line">Line {index + 1}</p>
      {/each}
      {#if !plain}<Button data-test="done" onclick={close}>Done</Button>{/if}
    {/snippet}
  </ListDetailPage>
</div>
<output data-test="state">{open === true ? "open" : "closed"}</output>
