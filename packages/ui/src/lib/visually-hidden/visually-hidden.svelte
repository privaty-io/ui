<script lang="ts">
  import { cn } from "../cn/cn.js";
  import type { VisuallyHiddenProps } from "./types.js";

  const { children, as = "span", class: className, ...rest }: VisuallyHiddenProps = $props();
</script>

<!-- Hiding is what this component does, not a skin, so the class is not a recipe. -->
<svelte:element this={as} {...rest} data-ui="visually-hidden" class={cn("sr-only", className)}>
  {@render children()}
</svelte:element>
