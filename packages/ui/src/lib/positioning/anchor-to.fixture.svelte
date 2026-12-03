<!-- An anchor and an element kept beside it. The anchor is fixed in the viewport, or inside a
     box that scrolls. -->
<script lang="ts">
  import { anchorTo, type AnchorToOptions } from "./anchor-to.js";
  import type { AnchorRect } from "./compute.js";

  interface Props {
    options?: AnchorToOptions;
    /** Where the anchor is: in the viewport, or in the scrolling box. */
    at?: { left: number; top: number };
    anchorSize?: { width: number; height: number };
    size?: { width: number; height: number };
    /** A rectangle to anchor to, in place of the element. */
    rect?: AnchorRect;
    scrolls?: boolean;
    /** The floating element is a popover, closed until it is shown. */
    layer?: boolean;
  }

  const {
    options = {},
    at = { left: 100, top: 100 },
    anchorSize = { width: 80, height: 30 },
    size = { width: 120, height: 60 },
    rect,
    scrolls = false,
    layer = false,
  }: Props = $props();

  let anchor = $state<HTMLElement | null>(null);
</script>

{#snippet target()}
  <button
    bind:this={anchor}
    type="button"
    data-test="anchor"
    style:position={scrolls ? "absolute" : "fixed"}
    style:left="{at.left}px"
    style:top="{at.top}px"
    style:width="{anchorSize.width}px"
    style:height="{anchorSize.height}px"
    style:padding="0"
    style:border="0"
  >
    A
  </button>
{/snippet}

{#if scrolls}
  <div
    data-test="scroller"
    style="position: fixed; left: 0; top: 0; width: 300px; height: 200px; overflow: auto"
  >
    <div style="position: relative; width: 900px; height: 900px">{@render target()}</div>
  </div>
{:else}
  {@render target()}
{/if}
<div
  data-test="floating"
  popover={layer ? "manual" : undefined}
  style="position: fixed; inset: auto; margin: 0; border: 0; padding: 0; overflow: hidden; box-sizing: border-box"
  style:width="{size.width}px"
  style:height="{size.height}px"
  style:max-height="var(--ui-available-height)"
  {@attach anchorTo(rect ?? anchor, options)}
>
  <input data-test="inside" aria-label="Inside" style="width: 40px" />
</div>
