<!-- Internal. One run through what a `NavList` holds: every entry inside is told which. -->
<script lang="ts">
  import type { Snippet } from "svelte";
  import { setPass, type NavPass } from "./pass.js";

  interface Props {
    pass: NavPass;
    children: Snippet;
  }

  const { pass, children }: Props = $props();

  // svelte-ignore state_referenced_locally
  setPass(pass);
</script>

{@render children()}
