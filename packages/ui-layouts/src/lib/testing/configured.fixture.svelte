<script lang="ts">
  import { setUiConfig } from "@privaty/ui";
  import { untrack } from "svelte";
  import CenteredPage from "../centered-page/centered-page.svelte";
  import Frame from "../frame/frame.svelte";
  import Header from "../header/header.svelte";
  import Probe from "../nav/probe.fixture.svelte";
  import PageHeader from "../page-header/page-header.svelte";
  import Page from "../page/page.svelte";
  import type { ConfiguredPage } from "./configured.fixture.js";

  const { config, centered = false }: ConfiguredPage = $props();

  const around = untrack(() => config);
  if (around) setUiConfig(around);
</script>

<Probe name="outside" />
<Frame>
  <Header title="Cellar" />
  {#if centered}
    <CenteredPage title="Sign in">The form</CenteredPage>
  {:else}
    <Page>
      <PageHeader title="Order" backHref="/orders" />
    </Page>
  {/if}
</Frame>
