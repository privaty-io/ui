<script lang="ts">
  import { revealAlong, ScrollArea } from "@privaty/ui";
  import { useDefaults, useRecipe } from "@privaty/ui/recipes";
  import { tick } from "svelte";
  import { extendNavScope } from "../nav/context.js";
  import { warnOfNavs } from "../nav/landmarks.svelte.js";
  import NavPass from "../nav/nav-pass.svelte";
  import type { NavPass as Pass } from "../nav/pass.js";
  import { NavRoster } from "../nav/roster.svelte.js";
  import { navListRecipe } from "../theme/recipes.js";
  import type { NavListProps } from "./types.js";

  let {
    orientation: orientationProp,
    variant: variantProp,
    size: sizeProp,
    currentPath,
    children,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: NavListProps = $props();

  const defaults = useDefaults("NavList", ["variant", "size"]);
  const recipe = useRecipe(navListRecipe);
  const variant = $derived(variantProp ?? defaults()?.variant ?? "ghost");
  const size = $derived(sizeProp ?? defaults()?.size);

  // What the entries are told: this list's path where it has one, and which way it lies. A
  // `Header` has said `horizontal` for a list that says nothing.
  const scope = extendNavScope({
    currentPath: (around) => currentPath ?? around,
    orientation: (around) => orientationProp ?? around ?? "vertical",
  });
  const orientation = $derived(scope.orientation ?? "vertical");

  const roster = new NavRoster(() => scope.currentPath);
  const run = (kind: Pass["kind"]): Pass => ({
    kind,
    roster,
    get variant() {
      return variant;
    },
  });
  const passes = { survey: run("survey"), draw: run("draw") };

  // The component's own hold on its elements. `ref` is the consumer's.
  let element = $state<HTMLElement | null>(null);
  let scroller = $state<HTMLDivElement | null>(null);

  warnOfNavs(
    () => element,
    () => [rest["aria-label"], rest["aria-labelledby"]],
  );

  // The current entry is in view as the list comes, and when the page changes. The list
  // scrolls itself for it: `scrollIntoView` would move the page as well.
  $effect(() => {
    const [box, axis] = [scroller, orientation];
    void scope.currentPath;
    if (!box) return;
    let gone = false;
    void tick().then(() => {
      const item = box.querySelector<HTMLElement>('[data-ui="nav-item"][data-current]');
      if (!gone && item) revealAlong(box, item, axis);
    });
    return () => {
      gone = true;
    };
  });
</script>

<nav
  data-ui="nav-list"
  {...rest}
  bind:this={
    () => element,
    (node) => {
      element = node;
      ref = node;
    }
  }
  data-orientation={orientation}
  data-variant={variant}
  data-size={size}
  class={recipe.root({ orientation, variant, size }, className)}
>
  <!-- The first run: every entry says what it is, and draws nothing. Something a project
       wrote that is no entry is rendered here as well, out of sight. -->
  <ul hidden><NavPass pass={passes.survey} {children} /></ul>
  <ScrollArea
    data-ui="nav-list.scroller"
    {orientation}
    shadows={orientation === "horizontal"}
    bind:ref={scroller}
    class={recipe.part("scroller")}
  >
    <ul data-ui="nav-list.list" class={recipe.part("list", classes?.list)}>
      <NavPass pass={passes.draw} {children} />
    </ul>
  </ScrollArea>
</nav>
