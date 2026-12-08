<script lang="ts">
  import { Button, Kbd, Link, SearchInput } from "@privaty/ui";
  import { Footer, Header, Page } from "@privaty/ui-layouts";
</script>

<Page title="Bars in a narrow box" description="Drag the corner of a box to change its width">
  <p class="mb-3 max-w-prose text-ui-muted">
    A header goes by the room it has, not by the screen. Short of room it drops its description
    first; then what stands in its middle takes a row of its own, under the brand and the actions. A
    footer lets what trails drop below.
  </p>

  {#each ["48rem", "30rem", "18rem"] as width (width)}
    <div
      class="mb-4 max-w-full resize-x overflow-auto rounded-ui-surface bg-ui-canvas p-2"
      style:width
    >
      <div class="grid gap-2">
        <Header
          title="Cellar Ops"
          description="Stock and deliveries"
          role="region"
          aria-label={`Cellar Ops, ${width}`}
        >
          <SearchInput label="Search the cellar" labelPlacement="hidden" placeholder="Search" />
          {#snippet actions()}
            <Button size="sm">Export</Button>
          {/snippet}
        </Header>
        <Footer role="region" aria-label={`Cellar status, ${width}`}>
          42 orders, 3 pending, <Link href="/layouts/order">one of them late</Link>
          {#snippet trailing()}
            <Kbd>?</Kbd> for shortcuts
          {/snippet}
        </Footer>
      </div>
    </div>
  {/each}
</Page>
