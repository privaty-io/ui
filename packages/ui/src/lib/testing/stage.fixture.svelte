<!-- Renders any component, once per set of props, inside config and density of the test's choosing. -->
<script lang="ts" generics="Props extends Record<string, unknown>">
  import type { Component } from "svelte";
  import { setUiConfig } from "../config/context.svelte.js";
  import type { PartialUiConfig } from "../config/types.js";
  import type { Density } from "../types.js";

  interface StageProps {
    component: Component<Props>;
    instances: Props[];
    config?: PartialUiConfig | (() => PartialUiConfig);
    density?: Density;
    class?: string;
    /** Binds every instance's `ref`, for a component that has one. `boundRefs()` returns them. */
    bindRefs?: boolean;
  }

  const {
    component: Tested,
    instances,
    config,
    density,
    class: className,
    bindRefs,
  }: StageProps = $props();

  const refs: (HTMLElement | null | undefined)[] = $state([]);

  export function boundRefs(): (HTMLElement | null | undefined)[] {
    return refs;
  }

  // svelte-ignore state_referenced_locally
  if (config) setUiConfig(config);
</script>

<div data-test="stage" data-ui-density={density} class={className}>
  {#each instances as props, index (index)}
    {#if bindRefs}
      <Tested {...props} bind:ref={refs[index]} />
    {:else}
      <Tested {...props} />
    {/if}
  {/each}
</div>
