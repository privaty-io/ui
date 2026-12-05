<script lang="ts">
  import { untrack } from "svelte";
  import { on } from "svelte/events";
  import { useDefaults } from "../config/use-defaults.js";
  import { whileCoarse } from "../presentation/viewport.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { truncateRecipe } from "../theme/recipes.js";
  import TooltipHint from "../tooltip/tooltip-hint.svelte";
  import { isClipped, pressableAround, watchClipping } from "./clipping.js";
  import type { TruncateProps } from "./types.js";

  let {
    children,
    lines: linesProp,
    tooltip: tooltipProp,
    focusable: focusableProp,
    placement: placementProp,
    class: className,
    ref = $bindable(),
    ...rest
  }: TruncateProps = $props();

  const defaults = useDefaults("Truncate", ["lines", "tooltip", "focusable", "placement"]);
  const recipe = useRecipe(truncateRecipe);

  const lines = $derived(Math.max(1, Math.floor(linesProp ?? defaults()?.lines ?? 1)));
  const tooltip = $derived(tooltipProp ?? defaults()?.tooltip ?? true);
  const focusable = $derived(focusableProp ?? defaults()?.focusable ?? true);
  const placement = $derived(placementProp ?? defaults()?.placement ?? "top-start");

  let element = $state<HTMLSpanElement | null>(null);
  let clipped = $state(false);
  // Opened in place by a tap. A reading aid for the moment, so it is no prop.
  let expanded = $state(false);
  let full = $state("");
  // The pressable element the text is the label of. It shows the tooltip and takes the focus.
  let host = $state<HTMLElement | null>(null);

  function measure(): void {
    // Opened, nothing is clipped, and it still does not fit.
    if (!element || expanded) return;
    clipped = isClipped(element, lines > 1);
    if (!clipped) return;
    full = element.textContent.trim();
    host = pressableAround(element);
  }

  $effect((): (() => void) | undefined => {
    if (!element) return undefined;
    return watchClipping(element, measure);
  });

  // The limit and the opened state change what fits without changing a box that is watched.
  $effect(() => {
    void lines;
    void expanded;
    untrack(measure);
  });

  // A listener beside the consumer's own `onclick`, which stays theirs. It is there only where
  // a tap opens the text: a tooltip never shows on touch, and inside something pressable the
  // tap is that element's. NVDA calls whatever listens for a click "clickable".
  const taps = (node: HTMLElement): (() => void) | undefined => {
    if (!clipped || host) return undefined;
    return whileCoarse(() =>
      on(node, "click", () => {
        expanded = !expanded;
      }),
    );
  };
</script>

<!-- Clipped text is a tab stop so that a keyboard user who sees the page can read the rest. It
     stays text: it gets no role. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<span
  data-ui="truncate"
  {...rest}
  bind:this={
    () => element,
    (node) => {
      element = node;
      ref = node;
    }
  }
  tabindex={clipped && focusable && !host ? 0 : rest.tabindex}
  data-lines={lines > 1 ? lines : undefined}
  data-clipped={clipped ? "" : undefined}
  data-expanded={expanded ? "" : undefined}
  class={recipe.root(undefined, className)}
  style:-webkit-line-clamp={lines > 1 && !expanded ? lines : undefined}
  {@attach taps}>{@render children()}</span
>
<!-- The bubble repeats text that is in the page whole, and it is written inside whatever the
     text is the label of: unhidden, a button would be named by its text twice. -->
{#if tooltip && clipped && !expanded && element}
  <TooltipHint
    target={host ?? element}
    anchor={element}
    pressable={host !== null}
    content={full}
    {placement}
    aria-hidden="true"
  />
{/if}
