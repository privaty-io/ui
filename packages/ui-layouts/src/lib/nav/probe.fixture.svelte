<!-- Says what `getNavContext` gives where it stands, and how often it was created. -->
<script lang="ts" module>
  let made = 0;
</script>

<script lang="ts">
  import { getNavContext } from "./context.js";

  const { name = "nav" }: { name?: string } = $props();

  const context = getNavContext();
  made += 1;
  const count = made;
</script>

<output
  data-test={name}
  data-path={context.currentPath ?? "none"}
  data-orientation={context.orientation}
  data-collapsed={String(context.collapsed)}
  data-made={count}
></output>
