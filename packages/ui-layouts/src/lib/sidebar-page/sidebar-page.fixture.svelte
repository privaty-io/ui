<script lang="ts">
  import "../testing/tailwind.fixture.css";
  import Package from "@lucide/svelte/icons/package";
  import { Button, setUiConfig } from "@privaty/ui";
  import { untrack } from "svelte";
  import NavItem from "../nav-item/nav-item.svelte";
  import NavList from "../nav-list/nav-list.svelte";
  import SidebarToggle from "../sidebar-toggle/sidebar-toggle.svelte";
  import SidebarPage from "./sidebar-page.svelte";
  import type { SidebarPagePage } from "./sidebar-page.fixture.js";

  const {
    config,
    box = "h-96 w-full",
    style,
    collapsed: collapsedGiven,
    collapsible,
    open: openGiven,
    side,
    compactBar,
    bare = false,
    entries = 3,
    path,
    lines = 2,
    plain = false,
    own,
    inner = false,
    named,
    refuse = false,
    stray = false,
    onopenchange,
    oncollapsedchange,
  }: SidebarPagePage = $props();

  const around = untrack(() => config);
  if (around) setUiConfig(around);

  // What the page writes is held here, from the start as a server needs it, and takes a new
  // value when a test sets one.
  let collapsed = $state(untrack(() => collapsedGiven));
  let open = $state(untrack(() => openGiven));
  $effect.pre(() => {
    collapsed = collapsedGiven;
  });
  $effect.pre(() => {
    open = openGiven;
  });

  // A press on a link would leave the test's page.
  const stay = (event: MouseEvent): void => {
    event.preventDefault();
  };
</script>

{#if stray}<SidebarToggle data-test="stray" />{/if}
<div class={box} {style} data-test="box">
  <SidebarPage
    bind:collapsed
    bind:open={
      () => open,
      (next) => {
        if (next === true || !refuse) open = next;
      }
    }
    {collapsible}
    {side}
    {compactBar}
    {bare}
    {onopenchange}
    {oncollapsedchange}
  >
    {#snippet sidebar({ collapsed: rail, inDrawer, close })}
      <p data-test="brand" class="h-8 flex-none">
        {rail ? "C" : "Cellar"}{inDrawer ? " drawer" : ""}
      </p>
      {#if inner}<SidebarToggle data-test="inner" />{/if}
      <NavList aria-label="Back office" currentPath={path}>
        {#each { length: entries }, index (index)}
          <NavItem
            href={`/app/${index}`}
            icon={Package}
            data-test={`entry-${index}`}
            onclick={stay}
          >
            Entry {index}
          </NavItem>
        {/each}
      </NavList>
      <button type="button" class="h-8 flex-none" data-test="after" onclick={close}
        >Signed in</button
      >
    {/snippet}
    {#snippet bar()}<span data-test="section">Cellar</span>{/snippet}
    {#if own}<SidebarToggle showOn={own} data-test="own" />{/if}
    {#if named !== undefined}<SidebarToggle
        label={named}
        variant="secondary"
        size="sm"
        data-test="named"
      />{/if}
    {#each { length: lines }, index (index)}
      <p class="h-10" data-test="line">Line {index + 1}</p>
    {/each}
    {#if !plain}<Button data-test="inside">Inside</Button>{/if}
  </SidebarPage>
</div>
<output data-test="state"
  >{collapsed === true ? "rail" : "wide"} {open === true ? "open" : "closed"}</output
>
