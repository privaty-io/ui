<!-- Internal. The bubble of a tooltip and everything that shows and hides it, for a trigger
     that is handed in as an element. `Tooltip` and the `tooltip` attachment are both this. -->
<script lang="ts">
  import { DEV } from "esm-env";
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { useDefaults } from "../config/use-defaults.js";
  import Content from "../internal/content.svelte";
  import { tabStopsIn } from "../internal/focusable.js";
  import { anchorTo, lengthAt } from "../positioning/anchor-to.js";
  import { Presence } from "../presence/presence.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { tooltipRecipe } from "../theme/recipes.js";
  import { Hint } from "./hint.svelte.js";
  import type { TooltipProps } from "./types.js";

  interface Props extends Omit<TooltipProps, "trigger" | "children" | "relation"> {
    target: HTMLElement | null;
    /** What the bubble stands beside, where that is not the target. */
    anchor?: HTMLElement | null;
    /** Whether the target is something that is pressed. Default `true`. */
    pressable?: boolean;
    content: string | Snippet;
  }

  let {
    target,
    anchor,
    pressable = true,
    content,
    open: openProp = $bindable(),
    disabled = false,
    openDelay,
    closeDelay,
    placement,
    offset: offsetProp,
    flip,
    shift,
    viewportPadding,
    onopenchange,
    class: className,
    ref = $bindable(),
    ...rest
  }: Props = $props();
  const open = $derived(openProp ?? false);

  const defaults = useDefaults("Tooltip", ["openDelay", "closeDelay", "placement", "offset"]);
  const recipe = useRecipe(tooltipRecipe);

  let bubble = $state<HTMLDivElement | null>(null);
  const shown = $derived(open && !disabled);
  const offset = $derived(offsetProp ?? defaults()?.offset);

  const hint = new Hint({
    target: () => target,
    open: () => open,
    write: (next) => {
      openProp = next;
    },
    disabled: () => disabled,
    pressable: () => pressable,
    openDelay: () => openDelay ?? defaults()?.openDelay ?? 300,
    closeDelay: () => closeDelay ?? defaults()?.closeDelay ?? 100,
    onopenchange: () => onopenchange,
  });
  const presence = new Presence({ open: () => shown, element: () => bubble });

  const position: Attachment<HTMLElement> = (node) => {
    node.showPopover();
    return anchorTo(anchor ?? target, {
      placement: placement ?? defaults()?.placement ?? "top",
      offset: offset ?? lengthAt(node, "var(--ui-tooltip-offset, var(--ui-popup-offset, 0px))"),
      flip,
      shift,
      viewportPadding,
    })(node);
  };

  if (DEV) {
    $effect(() => {
      if (bubble && tabStopsIn(bubble).length > 0) {
        console.warn(
          "[@privaty/ui] Tooltip: its content can be focused. A tooltip is never interactive; " +
            "use a Popover.",
        );
      }
    });
  }
</script>

{#if presence.present}
  <div
    data-ui="tooltip"
    {...rest}
    popover="manual"
    role="tooltip"
    data-state={presence.state}
    inert={!shown}
    class={recipe.root(undefined, className)}
    bind:this={
      () => bubble,
      (node) => {
        bubble = node;
        ref = node;
      }
    }
    onpointerenter={hint.enter}
    onpointerleave={hint.leave}
    {@attach position}
  >
    <Content value={content} />
  </div>
{/if}
