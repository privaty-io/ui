<script lang="ts">
  import Self from "./config-provider.fixture.svelte";
  import Reader from "./config-reader.fixture.svelte";
  import { setUiConfig } from "./context.svelte.js";
  import type { PartialUiConfig } from "./types.js";

  interface Props {
    config?: PartialUiConfig | (() => PartialUiConfig);
    /** Config for a second provider inside this one. */
    inner?: PartialUiConfig;
    name?: string;
  }

  const { config, inner, name = "outer" }: Props = $props();

  // svelte-ignore state_referenced_locally
  if (config) setUiConfig(config);
</script>

<Reader {name} />
{#if inner}
  <Self config={inner} name="inner" />
{/if}
<Reader name="{name}-after" />
