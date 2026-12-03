<script lang="ts">
  import { DEV } from "esm-env";
  import { untrack } from "svelte";
  import { useDefaults } from "../config/use-defaults.js";
  import { tabStopsIn } from "../internal/focusable.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { scrollAreaRecipe } from "../theme/recipes.js";
  import { edgesOf, overflows, watchScrolling } from "./edges.js";
  import type { ScrollAreaProps } from "./types.js";

  let {
    orientation: orientationProp,
    shadows: shadowsProp,
    children,
    class: className,
    ref = $bindable(),
    ...rest
  }: ScrollAreaProps = $props();

  const defaults = useDefaults("ScrollArea", ["orientation", "shadows"]);
  const recipe = useRecipe(scrollAreaRecipe);
  // The component's own hold on its element. `ref` is the consumer's: left unbound, it is reset
  // whenever props spread onto the component change.
  let element = $state<HTMLDivElement | null>(null);

  const orientation = $derived(orientationProp ?? defaults()?.orientation ?? "vertical");
  const shadows = $derived(shadowsProp ?? defaults()?.shadows ?? false);
  const named = $derived(rest["aria-label"] !== undefined || rest["aria-labelledby"] !== undefined);

  // Everything below is measured, so it starts after hydration: the server renders a plain
  // scrolling element.
  let beyond = $state.raw({ top: false, bottom: false, left: false, right: false });
  let tabStop = $state(false);

  function measure(area: HTMLElement): void {
    const next = edgesOf(area, orientation);
    const previous = untrack(() => beyond);
    if (
      next.top !== previous.top ||
      next.bottom !== previous.bottom ||
      next.left !== previous.left ||
      next.right !== previous.right
    ) {
      beyond = next;
    }
    tabStop = overflows(area, orientation) && tabStopsIn(area).length === 0;
  }

  $effect(() => {
    const area = element;
    if (!area) return;
    return watchScrolling(area, () => {
      measure(area);
    });
  });

  $effect(() => {
    if (DEV && tabStop && !named) {
      console.warn(
        "[@privaty/ui] ScrollArea: it overflows with nothing focusable inside, so it is a tab " +
          "stop. Name it with aria-label or aria-labelledby.",
      );
    }
  });
</script>

<!-- A region that scrolls and holds nothing focusable has to be a tab stop itself, or the keyboard
     cannot scroll it. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  data-ui="scroll-area"
  role={named ? "group" : undefined}
  tabindex={tabStop ? 0 : undefined}
  {...rest}
  bind:this={
    () => element,
    (node) => {
      element = node;
      ref = node;
    }
  }
  data-orientation={orientation}
  data-shadows={shadows ? "" : undefined}
  data-overflow-top={beyond.top ? "" : undefined}
  data-overflow-bottom={beyond.bottom ? "" : undefined}
  data-overflow-left={beyond.left ? "" : undefined}
  data-overflow-right={beyond.right ? "" : undefined}
  class={recipe.root({ orientation }, className)}
>
  {@render children()}
</div>
