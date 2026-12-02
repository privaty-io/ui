<!-- A skip link at the top of a small page: navigation, then the main content it jumps to. -->
<script lang="ts">
  import SkipLink from "./skip-link.svelte";
  import type { SkipLinkProps } from "./types.js";

  interface Props extends SkipLinkProps {
    /** Gives the target a tabindex of its own. */
    focusableTarget?: boolean;
  }

  const { focusableTarget = false, ...rest }: Props = $props();
</script>

<SkipLink {...rest} />
<nav><a data-test="nav" href="/elsewhere">Elsewhere</a></nav>
<!-- svelte-ignore a11y_no_noninteractive_tabindex (a target that takes focus from script) -->
<main id="main" data-test="main" tabindex={focusableTarget ? -1 : undefined}>
  <button type="button" data-test="first">First in main</button>
</main>
<section id="other" data-test="other">Another place</section>
