<script lang="ts">
  import { Badge, Button, Link, Tile, ToggleButton } from "@privaty/ui";
  import { Page, PageHeader } from "@privaty/ui-layouts";

  let only = $state(false);
  const lines = [
    ["Comté, 24 months", "2 wheels"],
    ["Beaufort d'alpage", "1 wheel"],
    ["Reblochon fermier", "12 pieces"],
    ["Bleu d'Auvergne", "3 pieces"],
  ] as const;
</script>

<Page>
  <PageHeader
    title="Order 4711"
    description="Fromagerie du Lac, due on Thursday"
    backHref="/layouts"
    backLabel="Back to inventory"
  >
    {#snippet breadcrumbs()}
      <nav aria-label="Breadcrumbs" class="flex items-center gap-1 text-ui-sm text-ui-muted">
        <Link href="/layouts">Fromage HQ</Link> / <Link href="/layouts">Orders</Link> /
        <span>4711</span>
      </nav>
    {/snippet}
    {#snippet actions()}
      <Button>Print label</Button>
      <Button variant="primary">Mark packed</Button>
    {/snippet}

    <div class="flex items-center gap-2">
      <ToggleButton bind:pressed={only} size="sm">Only what is missing</ToggleButton>
      <Badge>{only ? 1 : lines.length} lines</Badge>
    </div>
  </PageHeader>

  <p class="mb-3 max-w-prose text-ui-muted">
    A <code>PageHeader</code> written out, with a trail, a back link, actions and a row of its own under
    the title. Make the window narrow: the actions take a line of their own, and the trail goes, since
    the back link is the shorter way up.
  </p>
  <div class="grid gap-2">
    {#each only ? lines.slice(3) : lines as [name, amount] (name)}
      <Tile variant="inset" class="flex items-center justify-between gap-3">
        <span>{name}</span><span class="text-ui-muted">{amount}</span>
      </Tile>
    {/each}
  </div>
</Page>
