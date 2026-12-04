<script lang="ts">
  import { DEV } from "esm-env";
  import { untrack } from "svelte";
  import { createAttachmentKey } from "svelte/attachments";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import Icon from "../icon/icon.svelte";
  import Content from "../internal/content.svelte";
  import type { TriggerProps } from "../layers/types.js";
  import { Presence } from "../presence/presence.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { collapsibleRecipe, pressableRecipe } from "../theme/recipes.js";
  import { grow, holdHeight, release } from "./height.js";
  import type { CollapsibleProps } from "./types.js";

  let {
    open = $bindable(),
    title,
    disabled = false,
    keepMounted: keepMountedProp,
    children,
    trigger,
    onopenchange,
    class: className,
    classes,
    ref = $bindable(),
    id: idProp,
    ...rest
  }: CollapsibleProps = $props();

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("Collapsible", ["keepMounted"]);
  const recipe = useRecipe(collapsibleRecipe);
  const pressable = useRecipe(pressableRecipe);

  const keepMounted = $derived(keepMountedProp ?? defaults()?.keepMounted ?? false);
  const shown = $derived(open ?? false);
  const contentId = $derived(`${idProp ?? uid}-content`);
  let root = $state<HTMLDivElement | null>(null);
  let content = $state<HTMLDivElement | null>(null);
  let button = $state<HTMLElement | null>(null);

  const presence = new Presence({
    open: () => shown,
    element: () => content,
    // Kept in the page, it is hidden now. It starts from nothing the next time.
    onexited: () => {
      if (content) release(content);
    },
  });
  const inPage = $derived(shown || presence.present || keepMounted);

  function toggle(): void {
    if (disabled) return;
    const next = !shown;
    open = next;
    // A function binding may have refused.
    if (shown === next) onopenchange?.(next, { reason: "trigger" });
  }

  const key = createAttachmentKey();
  const triggerProps = $derived<TriggerProps>({
    "aria-expanded": shown,
    "aria-controls": inPage ? contentId : undefined,
    // The built-in trigger is disabled itself. One of the page's own says so this way.
    "aria-disabled": disabled && trigger ? true : undefined,
    onclick: toggle,
    [key]: (node: HTMLElement) => {
      button = node;
      return () => {
        if (button === node) button = null;
      };
    },
  });

  // Counts the turns, so that a way in that was turned back does not let go of the height.
  let turn = 0;

  // Before the closed state is written: the height the way out starts from, and focus, which
  // is not left in what goes.
  $effect.pre(() => {
    const closing = !shown;
    untrack(() => {
      if (!closing || !content) return;
      turn += 1;
      holdHeight(content);
      if (content.contains(document.activeElement)) button?.focus();
    });
  });

  // After the open state is written, and the content is in the page: the way in. Not for
  // content that is open as the page loads.
  let before: boolean | undefined;
  $effect(() => {
    const [now, node] = [shown, content];
    untrack(() => {
      const first = before === undefined;
      if (first || !now) before = now;
      if (first || !now || before || !node) return;
      before = true;
      const mine = ++turn;
      grow(node, () => mine === turn);
    });
  });

  if (DEV) {
    $effect(() => {
      if (title === undefined && !trigger) {
        console.warn("[@privaty/ui] Collapsible: no trigger. Give it a title, or a trigger.");
      } else if (trigger && !button) {
        console.warn(
          "[@privaty/ui] Collapsible: the trigger snippet did not spread its props onto an " +
            "element.",
        );
      }
    });
  }
</script>

<div
  data-ui="collapsible"
  {...rest}
  bind:this={
    () => root,
    (node) => {
      root = node;
      ref = node;
    }
  }
  id={idProp}
  data-state={presence.state}
  class={recipe.root(undefined, className)}
>
  {#if trigger}
    {@render trigger({ props: triggerProps, open: shown })}
  {:else}
    <button
      type="button"
      data-ui="collapsible.trigger"
      {disabled}
      {...triggerProps}
      class={pressable.root(undefined, recipe.part("trigger", classes?.trigger))}
    >
      <span
        data-ui="collapsible.chevron"
        aria-hidden="true"
        class={recipe.part("chevron", classes?.chevron)}
      >
        <Icon icon={config.icons.chevronDown} />
      </span>
      <span data-ui="collapsible.title" class={recipe.part("title", classes?.title)}>
        <Content value={title} />
      </span>
    </button>
  {/if}
  {#if inPage}
    <div
      bind:this={content}
      data-ui="collapsible.content"
      id={contentId}
      data-state={presence.state}
      hidden={!shown && !presence.present}
      inert={presence.leaving}
      class={recipe.part("content", classes?.content)}
    >
      {@render children()}
    </div>
  {/if}
</div>
