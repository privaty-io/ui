<!-- Internal. The bar at the top of a sheet: something to drag it by, and a tap on it closes
     the sheet. It is for a pointer only, with no tab stop and nothing said to assistive
     technology: the close button beside it does the same. -->
<script lang="ts">
  import type { SheetHandleProps } from "./types.js";

  const { class: className, onclose }: SheetHandleProps = $props();
</script>

<div
  data-ui="sheet.handle"
  data-swipe-grip
  aria-hidden="true"
  class={className}
  onclick={onclose}
></div>
