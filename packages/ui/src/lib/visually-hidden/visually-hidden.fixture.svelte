<script lang="ts">
  import VisuallyHidden from "./visually-hidden.svelte";

  const { as, text = "Opens in a new tab" }: { as?: string; text?: string } = $props();
</script>

<div data-test="box" class="inline-flex">
  <a href="/elsewhere">
    Report
    <VisuallyHidden {as} id="hint" class="note">{text}</VisuallyHidden>
  </a>
</div>
