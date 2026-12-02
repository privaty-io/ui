<script lang="ts">
  import { ThemeToggle, Tile } from "@privaty/ui";
</script>

<h1 class="sr-only">ThemeToggle</h1>

<Tile
  title="A button that steps through the preferences"
  description="System, then each theme. Every icon is in the markup and CSS shows the one that matches the root element, so the server renders the same button whatever the preference is."
>
  <div class="flex flex-wrap items-center gap-3">
    <ThemeToggle />
    <ThemeToggle variant="secondary" />
    <ThemeToggle variant="secondary" size="lg" />
  </div>
</Tile>
