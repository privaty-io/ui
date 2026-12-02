<script lang="ts">
  import { setUiConfig } from "../config/context.svelte.js";
  import type { PartialUiConfig } from "../config/types.js";
  import type { Density } from "../types.js";
  import Icon from "./icon.svelte";
  import type { IconProps } from "./types.js";

  interface Props {
    config?: PartialUiConfig;
    density?: Density;
    icons: IconProps[];
  }

  const { config, density, icons }: Props = $props();

  // svelte-ignore state_referenced_locally
  if (config) setUiConfig(config);
</script>

<div data-ui-density={density} class="flex w-4">
  {#each icons as props, index (index)}
    <Icon {...props} />
  {/each}
</div>
