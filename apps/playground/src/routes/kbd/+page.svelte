<script lang="ts">
  import { Kbd, Tile } from "@privaty/ui";
</script>

<h1 class="sr-only">Kbd</h1>

<Tile title="In text" description="One key per Kbd; the separator is plain text.">
  <p>Press <Kbd>Esc</Kbd> to close, or <Kbd label="Control">Ctrl</Kbd> + <Kbd>K</Kbd> to search.</p>
  <p class="mt-2 text-ui-sm text-ui-muted">
    Save <Kbd label="Command">⌘</Kbd><Kbd>S</Kbd>. A key shown as a symbol has a name.
  </p>
  <h2 class="mt-2 text-ui-xl font-ui-strong">It scales with the text: <Kbd>Enter</Kbd></h2>
</Tile>

<Tile title="On any surface" description="Border and background come from the text color.">
  <div class="flex flex-wrap items-center gap-3">
    <span class="rounded-ui-control bg-ui-inverse px-2 py-1 text-ui-on-inverse">
      Inverse <Kbd>Tab</Kbd>
    </span>
    <span class="rounded-ui-control bg-ui-accent px-2 py-1 text-ui-on-accent">
      Accent <Kbd>Tab</Kbd>
    </span>
    <span class="rounded-ui-control bg-ui-critical-soft px-2 py-1 text-ui-on-critical-soft">
      Critical <Kbd>Del</Kbd>
    </span>
  </div>
</Tile>
