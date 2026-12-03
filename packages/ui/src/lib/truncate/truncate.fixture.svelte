<!-- A text in a box of a set width: by itself, or as the label of a link or a button. -->
<script lang="ts">
  import Button from "../button/button.svelte";
  import Truncate from "./truncate.svelte";
  import type { TruncateProps } from "./types.js";

  interface Props {
    /** Props of the text. */
    truncate?: Partial<TruncateProps>;
    content?: string;
    width?: string;
    inside?: "nothing" | "link" | "button";
    /** How many of them, for a page full. */
    count?: number;
  }

  const {
    truncate = {},
    content = "Nordic Paper and Packaging Supplies of Greater Copenhagen",
    width = "120px",
    inside = "nothing",
    count = 1,
  }: Props = $props();

  let presses = $state(0);
</script>

<!-- Room above and beside the text, for a tooltip that stands where it is meant to. -->
<div style="padding: 80px">
  <button type="button" data-test="before">Before</button>
  <div data-test="box" style:width class="text-ui-sm">
    {#if inside === "link"}
      <a href="#orders" data-test="host" class="block"
        ><Truncate {...truncate}>{content}</Truncate></a
      >
    {:else if inside === "button"}
      <Button data-test="host" class="w-full" onclick={() => (presses += 1)}>
        <Truncate {...truncate}>{content}</Truncate>
      </Button>
    {:else}
      {#each { length: count }, index (index)}
        <Truncate {...truncate}>{content}</Truncate>
      {/each}
    {/if}
  </div>
  <button type="button" data-test="after">After</button>
  <output data-test="presses">{presses}</output>
</div>
