<!-- Shows what `getUiViewport` says. -->
<script lang="ts">
  import { getUiViewport } from "./viewport.svelte.js";

  const viewport = getUiViewport();
</script>

<output data-test="viewport">{String(viewport.compact)} {String(viewport.coarsePointer)}</output>
