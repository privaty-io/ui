<!-- Internal. One toast of the toaster: its time, its way in and out, its action and its
     swipe. The toaster says when time stands still and where focus goes as the toast leaves. -->
<script lang="ts">
  import { DEV } from "esm-env";
  import { untrack, type Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { announce } from "../announcer/announcer.js";
  import Button from "../button/button.svelte";
  import { getUiConfig } from "../config/context.svelte.js";
  import { gripAttribute, swipeToDismiss } from "../gestures/swipe.js";
  import Icon from "../icon/icon.svelte";
  import { isThenable } from "../internal/thenable.js";
  import { Presence } from "../presence/presence.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import Spinner from "../spinner/spinner.svelte";
  import { pressableRecipe, toastRecipe } from "../theme/recipes.js";
  import type { IconSource, Side } from "../types.js";
  import type { ToastEntry } from "./store.svelte.js";
  import type { ToastDismissReason, ToasterContent, ToasterPlacement } from "./types.js";

  interface Props {
    entry: ToastEntry;
    placement: ToasterPlacement;
    /** The toaster's time, for a toast that does not say its own. */
    duration: number;
    /** Time stands still. */
    paused: boolean;
    content?: Snippet<[ToasterContent]>;
    /** Sends the toast on its way out. `null`: nobody is told why. */
    leave: (reason: ToastDismissReason | null) => void;
    /** The toast is about to go, and still has the focus it may have. */
    onleaving: (element: HTMLElement) => void;
    onexited: () => void;
  }

  let { entry, placement, duration, paused, content, leave, onleaving, onexited }: Props = $props();

  const config = getUiConfig();
  const recipe = useRecipe(toastRecipe);
  const pressable = useRecipe(pressableRecipe);
  let element = $state<HTMLLIElement | null>(null);
  // The way in starts from here: the mark is taken off once the browser has seen it. A
  // `starting:` style would run again each time the region is shown anew, over a modal.
  let fresh = $state(true);

  const toast = $derived(entry.toast);
  const tone = $derived(toast.tone ?? "neutral");
  const dismissible = $derived(toast.dismissible ?? true);
  const loading = $derived(toast.loading === true);
  const lifetime = $derived(
    toast.duration ?? (toast.action || loading || tone === "critical" ? Infinity : duration),
  );
  const presence = new Presence({
    open: () => !entry.leaving,
    element: () => element,
    onexited: () => {
      onexited();
    },
  });

  $effect(() => {
    void element?.offsetHeight;
    fresh = false;
  });

  // A height can only collapse from a length. The toast's own is written just before the
  // closed state is, and read back so that the browser takes it as where the way out starts.
  $effect.pre(() => {
    const closing = entry.leaving;
    untrack(() => {
      if (!element || !closing) return;
      onleaving(element);
      const { height } = element.getBoundingClientRect();
      element.style.setProperty("--ui-toast-height", `${String(height)}px`);
      void element.offsetHeight;
    });
  });

  // The time a toast has left. It starts again when the toast is replaced or updated, and
  // stands still while the toaster says so.
  let left = 0;
  let timed = -1;
  $effect((): (() => void) | undefined => {
    if (entry.revision !== timed) {
      timed = entry.revision;
      left = lifetime;
    }
    if (paused || entry.leaving || left === Infinity) return undefined;
    const started = performance.now();
    const timer = setTimeout(() => {
      leave("timeout");
    }, left);
    return () => {
      clearTimeout(timer);
      left = Math.max(0, left - (performance.now() - started));
    };
  });

  // Said through the announcer, and again only when the text has changed: a role on the item
  // would be created with its text, and would read the buttons along with the message.
  const text = $derived.by(() => {
    const heading = toast.title?.trim() ?? "";
    const body = toast.description?.trim() ?? "";
    const pause = heading === "" || body === "" || /[.!?:;…]$/u.test(heading) ? " " : ". ";
    return `${heading}${pause}${body}`.trim();
  });
  $effect(() => {
    if (text === "") return;
    announce(text, { politeness: untrack(() => tone) === "critical" ? "assertive" : "polite" });
  });

  $effect(() => {
    if (DEV && !dismissible && lifetime === Infinity && !toast.action && !loading) {
      console.warn(
        "[@privaty/ui] toast: nothing on screen can remove this toast. Give it a duration or an action, or leave it dismissible.",
      );
    }
  });

  const mark = $derived.by((): IconSource | undefined => {
    if (toast.icon !== undefined) return toast.icon === false ? undefined : toast.icon;
    const icons: Record<string, IconSource | undefined> = {
      info: config.icons.info,
      positive: config.icons.positive,
      warning: config.icons.warning,
      critical: config.icons.critical,
    };
    return icons[tone];
  });

  // The button is busy until what this returns has settled. A rejection passes through it:
  // the toast stays, and the page hears of it as of any other.
  function act(): unknown {
    const result = toast.action?.onclick();
    if (!isThenable(result)) {
      leave("action");
      return undefined;
    }
    return Promise.resolve(result).then(() => {
      leave("action");
    });
  }

  function swiped(): boolean {
    leave("swipe");
    return true;
  }

  // Toward the edge the region is at, and toward the nearer side for one in a corner.
  const swipe: Attachment<HTMLElement> = (node) => {
    const rtl = getComputedStyle(node).direction === "rtl";
    const sides: Record<ToasterPlacement, Side> = {
      top: "top",
      bottom: "bottom",
      "top-start": rtl ? "right" : "left",
      "bottom-start": rtl ? "right" : "left",
      "top-end": rtl ? "left" : "right",
      "bottom-end": rtl ? "left" : "right",
    };
    return swipeToDismiss({ toward: sides[placement], dismiss: swiped })(node);
  };
</script>

{#if !entry.leaving || presence.present}
  <li
    bind:this={element}
    data-ui="toast"
    data-toast={entry.key}
    data-tone={tone}
    data-state={presence.state}
    data-fresh={fresh ? "" : undefined}
    data-loading={loading ? "" : undefined}
    data-swiped={entry.reason === "swipe" ? "" : undefined}
    {...{ [gripAttribute]: dismissible ? "" : undefined }}
    tabindex="-1"
    inert={presence.leaving}
    class={recipe.root({ tone, placement }, toast.class)}
    {@attach dismissible && swipe}
  >
    {#if loading}
      <span data-ui="toast.icon" class={recipe.part("icon")}>
        <Spinner aria-hidden="true" />
      </span>
    {:else if mark}
      <span data-ui="toast.icon" class={recipe.part("icon")}>
        <Icon icon={mark} />
      </span>
    {/if}
    <div data-ui="toast.content" class={recipe.part("content")}>
      {#if content}
        {@render content({ toast, dismiss: () => leave(null) })}
      {:else}
        <div data-ui="toast.title" class={recipe.part("title")}>{toast.title}</div>
        {#if toast.description !== undefined && toast.description !== ""}
          <div data-ui="toast.description" class={recipe.part("description")}>
            {toast.description}
          </div>
        {/if}
      {/if}
    </div>
    {#if toast.action}
      <Button data-ui="toast.action" size="sm" class={recipe.part("action")} onclick={act}>
        {toast.action.label}
      </Button>
    {/if}
    {#if dismissible}
      <button
        type="button"
        data-ui="toast.close"
        aria-label={config.labels.toast.close}
        class={pressable.root(undefined, recipe.part("close"))}
        onclick={() => {
          leave("close-button");
        }}
      >
        <Icon icon="close" />
      </button>
    {/if}
  </li>
{/if}
