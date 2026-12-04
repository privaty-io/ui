<script lang="ts">
  import { tick, untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { on } from "svelte/events";
  import { overflowsAlong, placeIndicator, revealAlong } from "../collection/indicator.js";
  import { isDisabledItem } from "../collection/roving.js";
  import { useDefaults } from "../config/use-defaults.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { edgesOf, watchScrolling, type Edges } from "../scroll-area/edges.js";
  import { tabsRecipe } from "../theme/recipes.js";
  import TabsPass from "./tabs-pass.svelte";
  import { TabsRoot } from "./tabs-root.svelte.js";
  import type { TabsProps } from "./types.js";

  let {
    value = $bindable(),
    orientation: orientationProp,
    variant: variantProp,
    activation: activationProp,
    size: sizeProp,
    keepMounted: keepMountedProp,
    children,
    onvaluechange,
    class: className,
    classes,
    ref = $bindable(),
    id: idProp,
    ...rest
  }: TabsProps = $props();

  const uid = $props.id();
  const defaults = useDefaults("Tabs", [
    "orientation",
    "variant",
    "activation",
    "size",
    "keepMounted",
  ]);
  const recipe = useRecipe(tabsRecipe);

  const orientation = $derived(orientationProp ?? defaults()?.orientation ?? "horizontal");
  const variant = $derived(variantProp ?? defaults()?.variant ?? "line");
  const activation = $derived(activationProp ?? defaults()?.activation ?? "automatic");
  const size = $derived(sizeProp ?? defaults()?.size);
  const keepMounted = $derived(keepMountedProp ?? defaults()?.keepMounted ?? false);

  const root = new TabsRoot({
    id: () => idProp ?? uid,
    value: () => value,
    write: (next) => {
      value = next;
    },
    onvaluechange: () => onvaluechange,
    orientation: () => orientation,
    activation: () => activation,
    keepMounted: () => keepMounted,
  });

  const none: Edges = { top: false, bottom: false, left: false, right: false };
  let indicator = $state<HTMLElement | null>(null);
  // Whether the indicator knows where the selected tab stands. Until it does, on a server and
  // before the page has hydrated, the tab draws its own.
  let placed = $state(false);
  // The tabs do not fit: the list scrolls, and fades at an edge with more beyond it.
  let scrolls = $state(false);
  let edges = $state.raw(none);

  // The indicator follows the selected tab. It slides there when another tab is selected, and
  // only then: where a tab stands also changes with the size of the list and of its text.
  function follow(moving: boolean): void {
    const { list } = root;
    if (!list || !indicator) return;
    root.arrange();
    placed = placeIndicator(indicator, root.selectedTab(), moving);
    scrolls = overflowsAlong(list, root.tabs(), orientation);
    const next = scrolls ? edgesOf(list, orientation) : none;
    if (JSON.stringify(next) !== JSON.stringify(edges)) edges = next;
  }

  function tabOf(target: EventTarget | null): HTMLElement | null {
    const tab = target instanceof Element ? target.closest<HTMLElement>("[role='tab']") : null;
    return tab?.parentElement === root.list ? tab : null;
  }

  // What the list does for every tab is listened for on the list, beside what the consumer
  // listens for there.
  const watch: Attachment<HTMLDivElement> = (node) => {
    root.list = node;
    const stop = watchScrolling(node, () => {
      untrack(() => {
        follow(false);
      });
    });
    const listeners = [
      on(node, "keydown", root.onkeydown),
      on(node, "click", (event) => {
        const tab = tabOf(event.target);
        if (tab) root.select(tab);
      }),
      // A press focuses a button that only says it is disabled.
      on(node, "mousedown", (event) => {
        const tab = tabOf(event.target);
        if (tab && isDisabledItem(tab)) event.preventDefault();
      }),
      on(node, "focusin", (event) => {
        const tab = tabOf(event.target);
        root.active = tab?.id ?? null;
        if (tab) revealAlong(node, tab, orientation);
      }),
      on(node, "focusout", (event) => {
        if (!tabOf(event.relatedTarget)) root.active = null;
      }),
    ];
    return () => {
      stop();
      for (const end of listeners) end();
    };
  };

  $effect(() => {
    // Another tab is selected, or the tabs are other tabs.
    void root.shown;
    if (!root.list || !indicator) return;
    untrack(() => {
      follow(true);
    });
  });

  // A list that scrolls keeps the selected tab in view, by scrolling itself and not the page.
  // It is a scroller only once the page has caught up with what was measured.
  $effect(() => {
    const { list, shown } = root;
    if (!list || !scrolls || shown === undefined) return;
    const axis = orientation;
    void tick().then(() => {
      const tab = root.selectedTab();
      if (tab?.isConnected) revealAlong(list, tab, axis);
    });
  });
</script>

<div
  data-ui="tabs"
  data-orientation={orientation}
  data-variant={variant}
  data-size={size}
  data-indicator={placed ? "" : undefined}
  class={recipe.root({ size, variant, orientation }, className)}
>
  <TabsPass pass={root.passes.collect} {children} />
  <div
    data-ui="tabs.list"
    {...rest}
    bind:this={
      () => root.list as HTMLDivElement | null,
      (node) => {
        root.list = node;
        ref = node;
      }
    }
    id={idProp}
    role="tablist"
    aria-orientation={orientation}
    data-scrolls={scrolls ? "" : undefined}
    data-shadows=""
    data-overflow-top={edges.top ? "" : undefined}
    data-overflow-bottom={edges.bottom ? "" : undefined}
    data-overflow-left={edges.left ? "" : undefined}
    data-overflow-right={edges.right ? "" : undefined}
    class={recipe.part("list", classes?.list)}
    {@attach watch}
  >
    <span
      bind:this={indicator}
      data-ui="tabs.indicator"
      aria-hidden="true"
      class={recipe.part("indicator", classes?.indicator)}
    ></span>
    <TabsPass pass={root.passes.tab} {children} />
  </div>
  <TabsPass pass={root.passes.panel} {children} />
</div>
