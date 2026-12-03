<!-- A component that forwards its rest props to one focusable element. -->
<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";

  const { ...rest }: HTMLInputAttributes = $props();
</script>

<input {...rest} data-test="control" />
