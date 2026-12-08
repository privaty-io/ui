<script lang="ts" module>
  function ignore(): void {
    // A press that nothing waits for.
  }
</script>

<script lang="ts">
  import "../testing/tailwind.fixture.css";
  import Boxes from "@lucide/svelte/icons/boxes";
  import House from "@lucide/svelte/icons/house";
  import LogOut from "@lucide/svelte/icons/log-out";
  import Package from "@lucide/svelte/icons/package";
  import { Badge } from "@privaty/ui";
  import Header from "../header/header.svelte";
  import NavGroup from "../nav-group/nav-group.svelte";
  import NavItem from "../nav-item/nav-item.svelte";
  import { extendNavScope } from "../nav/context.js";
  import NavList from "./nav-list.svelte";
  import type { NavPage } from "./nav-list.fixture.js";

  const {
    path,
    around,
    orientation,
    variant,
    size,
    box = "w-64",
    header = false,
    collapsed = false,
    onclose,
    onpress = ignore,
    groups = false,
    empty = false,
    long = false,
    extra = 0,
    icons = true,
    forced,
    acting,
    off = false,
    stray = false,
    label = "Back office",
    second,
  }: NavPage = $props();

  // What a `Frame` and a `SidebarPage` say to the navigation they hold.
  extendNavScope({
    currentPath: (outer) => around ?? outer,
    collapsed: () => collapsed,
    close: () => onclose,
  });

  let first = $state<HTMLAnchorElement | HTMLButtonElement | null>(null);

  // A press on a link would leave the test's page.
  const stay = (event: MouseEvent): void => {
    event.preventDefault();
  };
</script>

{#snippet list()}
  <NavList aria-label={label} currentPath={path} {orientation} {variant} {size}>
    <NavItem
      href="/app"
      icon={icons ? House : undefined}
      class="test-root"
      onclick={stay}
      bind:ref={first}
      data-test="overview"
    >
      Overview
    </NavItem>
    <NavItem
      href="/app/inventory"
      icon={icons ? Boxes : undefined}
      onclick={stay}
      data-test="inventory"
    >
      {long ? "Inventory of everything that is kept in the cellar" : "Inventory"}
    </NavItem>
    <NavItem
      href="/app/orders"
      icon={icons ? Package : undefined}
      current={forced}
      onclick={stay}
      data-test="orders"
    >
      Orders
      {#snippet trailing()}<Badge>12</Badge>{/snippet}
    </NavItem>
    <NavItem href="/app/settings" disabled onclick={stay} data-test="settings">Settings</NavItem>
    {#each { length: extra }, index (index)}
      <NavItem href={`/app/more-${index}`} onclick={stay} data-test={`more-${index}`}>
        More {index + 1}
      </NavItem>
    {/each}
    {#if groups}
      <NavGroup label="Admin" data-test="admin">
        <NavItem href="/app/users" onclick={stay} data-test="users">Users</NavItem>
        <NavItem href="/app/users/roles" onclick={stay} data-test="roles">Roles</NavItem>
      </NavGroup>
      <NavGroup data-test="reports">
        {#snippet label()}<em>Reports</em>{/snippet}
        <NavItem href="/app/reports" onclick={stay} data-test="monthly">Monthly</NavItem>
      </NavGroup>
    {/if}
    {#if empty}
      <NavGroup label="Nothing" data-test="nothing">
        {#if stray}<NavItem href="/app/nothing">Nothing</NavItem>{/if}
      </NavGroup>
    {/if}
    {#if stray}
      <NavItem data-test="nowhere">Nowhere</NavItem>
      <NavItem href="/" onclick={stay} data-test="root">Home</NavItem>
    {/if}
    <NavItem icon={LogOut} current={acting} disabled={off} onclick={onpress} data-test="sign-out">
      Sign out
    </NavItem>
  </NavList>
{/snippet}

{#if header}
  <Header title="Fromage HQ">{@render list()}</Header>
{:else}
  <div class={box} data-test="box">{@render list()}</div>
{/if}
{#if second !== undefined}
  <NavList aria-label={second === "" ? undefined : second}>
    <NavItem href="/account" onclick={stay}>Account</NavItem>
  </NavList>
{/if}
<output data-test="ref">{first?.dataset.test}</output>
