<script lang="ts">
  import { Canvas, SkipLink } from "@privaty/ui";
  import { useDefaults, useRecipe } from "@privaty/ui/recipes";
  import { DEV } from "esm-env";
  import { tick } from "svelte";
  import { warn } from "../internal/warn.js";
  import { extendNavScope } from "../nav/context.js";
  import { frameRecipe } from "../theme/recipes.js";
  import { setFrameContext } from "./context.js";
  import type { FrameProps } from "./types.js";

  let {
    currentPath,
    mainId: mainIdProp,
    skipLink: skipLinkProp,
    children,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: FrameProps = $props();

  const defaults = useDefaults("Frame", ["mainId", "skipLink"]);
  const recipe = useRecipe(frameRecipe);

  const mainId = $derived(mainIdProp ?? defaults()?.mainId ?? "main");
  const skipLink = $derived(skipLinkProp ?? defaults()?.skipLink ?? true);

  setFrameContext({
    get mainId() {
      return mainId;
    },
  });
  // A frame that is told no path leaves the one of a frame around it standing.
  extendNavScope({ currentPath: (around) => currentPath ?? around });

  $effect(() => {
    if (!DEV || !skipLink) return;
    // Asked again for every page: the scaffold is the route's.
    void currentPath;
    const id = mainId;
    let gone = false;
    void tick().then(() => {
      if (gone || document.querySelector(`#${CSS.escape(id)}`)) return;
      warn(
        "Frame",
        `the skip link leads to "#${id}", and nothing in the page has that id. A scaffold ` +
          "(Page, SidebarPage, CenteredPage, ListDetailPage) gives it to its main area.",
      );
    });
    return () => {
      gone = true;
    };
  });
</script>

<Canvas data-ui="frame" {...rest} bind:ref class={recipe.root(undefined, className)}>
  {#if skipLink}
    <SkipLink
      data-ui="frame.skip-link"
      href={`#${mainId}`}
      class={recipe.part("skipLink", classes?.skipLink)}
    />
  {/if}
  {@render children()}
</Canvas>
