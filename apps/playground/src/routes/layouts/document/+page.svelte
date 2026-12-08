<script lang="ts">
  import { Page } from "@privaty/ui-layouts";

  const notes = Array.from({ length: 14 }, (_, index) => 14 - index);
</script>

<Page
  scroll="page"
  title="Release notes"
  description="A page that scrolls as a whole"
  style="--ui-page-content-width: 42rem"
>
  <p class="mb-4 text-ui-muted">
    With <code>scroll="page"</code> the tile grows with its content and the page itself scrolls: the
    header goes out of view and the footer follows the text. The column is capped at a width by the
    token <code>--ui-page-content-width</code>, which has no value unless a project sets it.
  </p>
  {#each notes as version (version)}
    <section class="mb-6">
      <h2 class="text-ui-lg font-ui-medium">Version 1.{version}</h2>
      <p class="mt-1 text-ui-muted">
        The cellar's ledger now keeps the humidity of every shelf beside its temperature, and an
        order that is packed says which shelf each wheel came from. A delivery that is late is
        marked the morning after it was due, and no sooner.
      </p>
    </section>
  {/each}
</Page>
