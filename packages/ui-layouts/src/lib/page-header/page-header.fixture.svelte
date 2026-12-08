<script lang="ts">
  import "../testing/tailwind.fixture.css";
  import { Button, Link } from "@privaty/ui";
  import PageHeader from "./page-header.svelte";
  import type { PageHeaderPage } from "./page-header.fixture.js";

  const {
    width = "50rem",
    title = "Order 4711",
    description,
    backHref,
    backLabel,
    breadcrumbs = false,
    leading = false,
    actions = false,
    content = false,
    twice = false,
  }: PageHeaderPage = $props();

  let ref = $state<HTMLDivElement | null>();

  export function element(): HTMLDivElement | null | undefined {
    return ref;
  }
</script>

{#snippet trail()}<Link href="/orders" data-test="crumb">Orders</Link>{/snippet}
{#snippet lead()}<Button size="sm" data-test="lead">Menu</Button>{/snippet}
{#snippet end()}
  <Button data-test="act">Mark packed</Button><Button data-test="more">Print label</Button>
{/snippet}

<div style:width class="p-2" data-test="box">
  <PageHeader
    {title}
    {description}
    {backHref}
    {backLabel}
    breadcrumbs={breadcrumbs ? trail : undefined}
    leading={leading ? lead : undefined}
    actions={actions ? end : undefined}
    bind:ref
    data-mark="kept"
  >
    {#if content}<Button data-test="filter">Filter</Button>{/if}
  </PageHeader>
  {#if twice}<PageHeader title="Another" />{/if}
</div>
