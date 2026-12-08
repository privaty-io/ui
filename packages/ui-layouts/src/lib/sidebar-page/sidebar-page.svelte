<script lang="ts">
  import { Drawer, getUiConfig, getUiViewport, scrollEdges, Tile } from "@privaty/ui";
  import { useDefaults, useRecipe } from "@privaty/ui/recipes";
  import { tick } from "svelte";
  import { layoutLabels } from "../config.js";
  import { useMainId } from "../frame/context.js";
  import { warnOfMains } from "../internal/mains.svelte.js";
  import { warn } from "../internal/warn.js";
  import SidebarToggle from "../sidebar-toggle/sidebar-toggle.svelte";
  import { sidebarPageRecipe } from "../theme/recipes.js";
  import { setSidebarScope } from "./context.js";
  import { followSidebar } from "./follow.svelte.js";
  import SidebarScope from "./sidebar-scope.svelte";
  import type { SidebarPageCloseReason, SidebarPageProps } from "./types.js";

  let {
    collapsed: collapsedProp = $bindable(),
    collapsible: collapsibleProp,
    open: openProp = $bindable(),
    side: sideProp,
    compactBar: compactBarProp,
    bare = false,
    sidebar,
    bar,
    children,
    oncollapsedchange,
    onopenchange,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: SidebarPageProps = $props();

  const uid = $props.id();
  const config = getUiConfig();
  const viewport = getUiViewport();
  const defaults = useDefaults("SidebarPage", ["collapsible", "side", "compactBar"]);
  const recipe = useRecipe(sidebarPageRecipe);
  const mainId = useMainId();

  const collapsible = $derived(collapsibleProp ?? defaults()?.collapsible ?? true);
  const side = $derived(sideProp ?? defaults()?.side ?? "left");
  const compactBar = $derived(compactBarProp ?? defaults()?.compactBar ?? true);
  const collapsed = $derived(collapsible && (collapsedProp ?? false));
  const open = $derived(viewport.compact && (openProp ?? false));
  // The order the keyboard goes through the parts in, which is the order they are seen in.
  const order = $derived(
    side === "left" ? (["sidebar", "bar", "main"] as const) : (["bar", "main", "sidebar"] as const),
  );
  const sidebarId = `${uid}-sidebar`;
  const drawerId = `${uid}-drawer`;

  // A server renders both arrangements and a style shows one. Once the viewport is known,
  // what the other one holds is taken out of the page.
  let live = $state(false);
  $effect(() => {
    live = true;
  });

  let surface: HTMLDivElement | null | undefined = $state();
  let root: HTMLDivElement | null | undefined = $state();
  let inline: HTMLElement | null | undefined = $state();
  followSidebar({
    compact: () => viewport.compact,
    root: () => root,
    inline: () => inline,
    drawer: () => surface,
  });
  // A toggle a compact viewport shows, by the count of them. No state: nothing is drawn by it.
  let reach = 0;

  function request(next: boolean, reason: SidebarPageCloseReason): void {
    if (open === next) return;
    openProp = next;
    if ((openProp ?? false) === next) onopenchange?.(next, { reason });
  }

  function toggle(): void {
    if (viewport.compact) {
      request(!open, "trigger");
      return;
    }
    if (!collapsible) return;
    const next = !collapsed;
    collapsedProp = next;
    if ((collapsedProp ?? false) === next) oncollapsedchange?.(next, {});
  }

  setSidebarScope({
    get side() {
      return side;
    },
    get collapsible() {
      return collapsible;
    },
    get collapsed() {
      return collapsed;
    },
    get open() {
      return open;
    },
    get compact() {
      return viewport.compact;
    },
    sidebarId,
    drawerId,
    toggle,
    register: (reaches) => {
      if (reaches) reach += 1;
      return () => {
        if (reaches) reach -= 1;
      };
    },
  });

  warnOfMains("SidebarPage", () => !bare);
  $effect((): (() => void) | undefined => {
    if (compactBar) return;
    let gone = false;
    // After the toggles the page holds have said that they are there.
    void tick().then(() => {
      if (gone || reach > 0) return;
      warn(
        "SidebarPage",
        "no compact bar and no SidebarToggle inside. A small screen cannot reach the sidebar.",
      );
    });
    return () => {
      gone = true;
    };
  });
  // A drawer that is open as the viewport grows is closed: the sidebar is back in the flow.
  $effect(() => {
    if (!viewport.compact && live && openProp === true) openProp = false;
  });

  // In the drawer the focus starts at the entry of the page that is shown.
  const current = (): HTMLElement | null =>
    surface?.querySelector<HTMLElement>('[data-ui="nav-item.link"][aria-current]') ?? null;
  const stop = scrollEdges("vertical", {});
</script>

{#snippet column(inDrawer: boolean, close: () => void)}
  <div
    data-ui="sidebar-page.content"
    data-in-drawer={inDrawer ? "" : undefined}
    class={recipe.part("content", classes?.content)}
  >
    <SidebarScope
      collapsed={collapsed && !inDrawer}
      close={inDrawer
        ? () => {
            request(false, "select");
          }
        : undefined}
    >
      {@render sidebar({ collapsed: collapsed && !inDrawer, inDrawer, close })}
    </SidebarScope>
  </div>
{/snippet}

<div
  data-ui="sidebar-page"
  {...rest}
  bind:this={
    () => root,
    (node) => {
      root = node;
      ref = node;
    }
  }
  data-side={side}
  data-collapsed={collapsed ? "" : undefined}
  data-bare={bare ? "" : undefined}
  class={recipe.root({ side }, className)}
>
  {#each order as name (name)}
    {#if name === "sidebar"}
      {#if !viewport.compact}
        <Tile
          data-ui="sidebar-page.sidebar"
          id={sidebarId}
          bind:ref={inline}
          class={recipe.part("sidebar", classes?.sidebar)}
        >
          {#if collapsible}
            <SidebarToggle
              data-ui="sidebar-page.toggle"
              showOn="wide"
              class={recipe.part("toggle", classes?.toggle)}
            />
          {/if}
          {@render column(false, () => undefined)}
        </Tile>
      {/if}
    {:else if name === "bar"}
      {#if compactBar && (!live || viewport.compact)}
        <Tile data-ui="sidebar-page.bar" class={recipe.part("bar", classes?.bar)}>
          <SidebarToggle showOn="compact" />
          {@render bar?.()}
        </Tile>
      {/if}
    {:else if bare}
      <div data-ui="sidebar-page.main" data-bare="" class={recipe.part("main", classes?.main)}>
        {@render children()}
      </div>
    {:else}
      <Tile
        data-ui="sidebar-page.main"
        role="main"
        id={mainId()}
        class={recipe.part("main", classes?.main)}
        {@attach stop}
      >
        {@render children()}
      </Tile>
    {/if}
  {/each}
</div>

<Drawer
  data-ui="sidebar-page.drawer"
  id={drawerId}
  aria-label={layoutLabels(config).sidebarPage.sidebar}
  {side}
  bind:open={
    () => open,
    (next) => {
      openProp = next;
    }
  }
  onopenchange={(next, detail) => onopenchange?.(next, detail)}
  initialFocus={current}
  bind:ref={surface}
  class={recipe.part("drawer", classes?.drawer)}
>
  {#snippet children({ close })}
    {@render column(true, close)}
  {/snippet}
</Drawer>
