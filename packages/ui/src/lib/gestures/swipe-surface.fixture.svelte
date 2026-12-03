<!-- A surface that can be swiped away toward any edge, with something inside that scrolls. -->
<script lang="ts">
  import type { Side } from "../types.js";
  import { swipeToDismiss } from "./swipe.js";

  interface Props {
    toward?: Side;
    /** What is inside is larger than its box, both ways. */
    long?: boolean;
    /** Has something for a mouse to drag it by. */
    grip?: boolean;
  }

  const { toward = "right", long = false, grip = false }: Props = $props();

  let dismissed = $state(0);

  function dismiss(): boolean {
    dismissed += 1;
    return true;
  }
</script>

<div
  data-test="surface"
  style="position: fixed; left: 300px; top: 200px; width: 300px; height: 300px"
  {@attach swipeToDismiss({ toward, dismiss })}
>
  {#if grip}<div data-test="grip" data-swipe-grip style="height: 24px"></div>{/if}
  <div data-test="body" style="height: 200px; overflow: auto">
    <div style:width={long ? "3000px" : "auto"} style:height={long ? "3000px" : "100px"}>
      Content
    </div>
  </div>
  <output data-test="dismissed">{dismissed}</output>
</div>
