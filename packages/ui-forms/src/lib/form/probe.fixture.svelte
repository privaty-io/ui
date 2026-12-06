<!-- Says which form `getForm` finds where it stands. -->
<script lang="ts">
  import { getForm } from "./context.js";

  const { where }: { where: string } = $props();
  const form = getForm();
</script>

<output data-test="probe-{where}">{form?.id ?? "none"}</output>
