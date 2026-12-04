<script lang="ts">
  import { DEV } from "esm-env";
  import { onDestroy } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import Icon from "../icon/icon.svelte";
  import Content from "../internal/content.svelte";
  import { hasTabStop } from "../internal/focusable.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { pressableRecipe, tabRecipe } from "../theme/recipes.js";
  import type { TabEntry } from "./roster.svelte.js";
  import { usePass } from "./tabs-root.svelte.js";
  import type { TabProps } from "./types.js";

  let {
    value,
    label,
    icon,
    disabled = false,
    children,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: TabProps = $props();

  // `Tabs` renders its children once for each thing a tab is, and this says which it is now.
  const pass = usePass();
  const recipe = useRecipe(pressableRecipe, tabRecipe);
  const entry: TabEntry = {
    get value() {
      return value;
    },
    get disabled() {
      return disabled;
    },
  };
  if (pass) onDestroy(pass.roster.add(entry));

  // Of two tabs with one value the first is the tab, and the other renders nothing.
  const leads = $derived(pass?.roster.leads(entry) ?? false);
  const selected = $derived(pass?.root.isSelected(value) ?? false);
  const inPage = $derived(selected || (pass?.root.keepMounted ?? false));
  let button = $state<HTMLButtonElement | null>(null);
  // Whether Tab stops at something in the panel. Where it does not, the panel is the stop, so
  // that the keyboard can reach it and scroll it. A server cannot know, and says it is.
  let reachable = $state(false);

  const watchContent: Attachment<HTMLElement> = (node) => {
    const read = (): void => {
      reachable = hasTabStop(node);
    };
    const observer = new MutationObserver(read);
    observer.observe(node, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["disabled", "tabindex", "hidden", "inert", "href", "contenteditable"],
    });
    read();
    return () => {
      observer.disconnect();
    };
  };

  if (DEV && pass?.kind === "collect") {
    $effect(() => {
      if (leads) return;
      console.warn(
        `[@privaty/ui] Tab: more than one tab has the value ${JSON.stringify(value)}. ` +
          "The first is used.",
      );
    });
  }
</script>

{#if pass?.kind === "tab" && leads}
  <!-- A disabled tab is not natively disabled: it stays what a screen reader finds. -->
  <button
    data-ui="tab"
    {...rest}
    bind:this={
      () => button,
      (node) => {
        button = node;
        ref = node;
      }
    }
    type="button"
    id={pass.root.tabId(value)}
    role="tab"
    tabindex={pass.root.isTabStop(value) ? 0 : -1}
    aria-selected={selected}
    aria-controls={inPage ? pass.root.panelId(value) : undefined}
    aria-disabled={disabled ? true : undefined}
    class={recipe.root(undefined, className)}
  >
    {#if icon}
      <span data-ui="tab.icon" class={recipe.part("icon", classes?.icon)}>
        <Icon {icon} />
      </span>
    {/if}
    <span data-ui="tab.label" class={recipe.part("label", classes?.label)}>
      <Content value={label} />
    </span>
  </button>
{:else if pass?.kind === "panel" && leads && inPage}
  <div
    data-ui="tab.panel"
    id={pass.root.panelId(value)}
    role="tabpanel"
    aria-labelledby={pass.root.tabId(value)}
    tabindex={reachable ? undefined : 0}
    hidden={!selected}
    class={recipe.part("panel", classes?.panel)}
    {@attach watchContent}
  >
    {@render children()}
  </div>
{/if}
