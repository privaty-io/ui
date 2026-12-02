<script lang="ts">
  import { Button, SkipLink, Tile } from "@privaty/ui";
</script>

<h1 class="sr-only">SkipLink</h1>

<Tile
  title="The first thing Tab reaches"
  description="This playground's layout renders one. Reload, press Tab once, and it shows in the top corner; Enter moves focus to the main content without changing the address."
>
  <p class="text-ui-muted">
    It is hidden until it has focus, and takes no room. The one below is a second instance with a
    target and a text of its own: tab to it from the button.
  </p>
  <div class="mt-3 flex items-center gap-3">
    <Button>Tab from here</Button>
    <SkipLink href="#skip-target">Skip to the target</SkipLink>
  </div>
</Tile>

<Tile title="The target" id="skip-target">
  <p class="text-ui-muted">
    This tile is not focusable. It takes focus from the skip link without becoming a tab stop.
  </p>
  <Button class="mt-2">The next Tab lands here</Button>
</Tile>
