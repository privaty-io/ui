<!-- A scroll area of a known size, with content the test can lengthen, widen and make focusable. -->
<script lang="ts">
  import ScrollArea from "./scroll-area.svelte";
  import type { ScrollAreaProps } from "./types.js";

  interface Props extends Omit<ScrollAreaProps, "children"> {
    /** Each row is 24 px tall; the area shows four. */
    rows?: number;
    /** Makes every row a link. */
    links?: boolean;
    /** Makes the content 1000 px wide. */
    wide?: boolean;
  }

  const { rows = 20, links = false, wide = false, ...rest }: Props = $props();
</script>

<ScrollArea class="h-24 w-60" {...rest}>
  <div data-test="content" class={wide ? "w-[1000px]" : undefined}>
    {#each { length: rows }, row (row)}
      {#if links}
        <a class="block h-6" href="#row-{row}">Row {row}</a>
      {:else}
        <p class="h-6">Row {row}</p>
      {/if}
    {/each}
  </div>
</ScrollArea>
