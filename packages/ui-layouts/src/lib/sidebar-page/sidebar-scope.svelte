<!-- Internal. Tells the navigation of a sidebar where it stands. The sidebar in the flow and
     the one in the drawer say different things, and the main area beside them hears neither,
     so each is rendered inside one of these. -->
<script lang="ts">
  import type { Snippet } from "svelte";
  import { extendNavScope } from "../nav/context.js";

  interface Props {
    collapsed: boolean;
    close: (() => void) | undefined;
    children: Snippet;
  }

  const { collapsed, close, children }: Props = $props();

  extendNavScope({ collapsed: () => collapsed, close: () => close });
</script>

{@render children()}
