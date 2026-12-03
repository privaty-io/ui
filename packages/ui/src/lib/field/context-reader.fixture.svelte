<!-- Shows what `getFieldContext` returns where it stands. -->
<script lang="ts">
  import { getFieldContext } from "./context.svelte.js";

  const context = getFieldContext();
</script>

<output data-test="context"
  >{JSON.stringify({
    disabled: context.disabled,
    readonly: context.readonly,
    size: context.size ?? null,
    labelPlacement: context.labelPlacement,
    marker: context.marker,
  })}</output
>
