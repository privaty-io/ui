<!-- Internal. The two icons of a `SidebarToggle` as one: the one for a large screen and the one
     for a compact viewport, of which a style shows one. A server does not know the viewport,
     and its markup is the client's. -->
<script lang="ts">
  import { getUiConfig } from "@privaty/ui";
  import { useRecipe } from "@privaty/ui/recipes";
  import type { ClassValue } from "svelte/elements";
  import { layoutIcons } from "../config.js";
  import { sidebarScope } from "../sidebar-page/context.js";
  import { sidebarToggleRecipe } from "../theme/recipes.js";

  // What core's `Icon` hands an icon: its class, and attributes for the `<svg>`.
  type Props = { class?: ClassValue | null } & Record<string, unknown>;

  const { class: className, ...rest }: Props = $props();

  const config = getUiConfig();
  const recipe = useRecipe(sidebarToggleRecipe);
  const scope = sidebarScope();
  const icons = $derived(layoutIcons(config));
  const Wide = $derived(icons.sidebar);
  const Compact = $derived(icons.menu);
</script>

<Wide
  {...rest}
  class={recipe.part("wide", [className, scope?.side === "right" && recipe.part("mirrored")])}
/>
<Compact {...rest} class={recipe.part("compact", className)} />
