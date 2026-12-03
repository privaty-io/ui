<script lang="ts" module>
  // Whether a LoadingOverlay around this one is loading. One veil is shown: the outermost.
  const coveredKey = Symbol("loading-overlay");
</script>

<script lang="ts">
  import { DEV } from "esm-env";
  import { getContext, setContext, untrack } from "svelte";
  import { announce } from "../announcer/announcer.js";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import { isFocusable } from "../internal/focusable.js";
  import { spinnerDelay } from "../internal/spinner-delay.js";
  import { holdRegion } from "../layers/modality.js";
  import { closePopupsIn } from "../layers/stack.js";
  import { Presence } from "../presence/presence.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import Spinner from "../spinner/spinner.svelte";
  import { loadingOverlayRecipe } from "../theme/recipes.js";
  import type { LoadingOverlayProps } from "./types.js";
  import { centerInView } from "./visible-part.js";

  let {
    loading = false,
    label,
    doneLabel,
    size: sizeProp,
    children,
    class: className,
    classes,
    ref = $bindable(null),
    ...rest
  }: LoadingOverlayProps = $props();

  const config = getUiConfig();
  const defaults = useDefaults("LoadingOverlay", ["size"]);
  const recipe = useRecipe(loadingOverlayRecipe);

  let root = $state<HTMLDivElement | null>(null);
  let content = $state<HTMLDivElement | null>(null);
  let veil = $state<HTMLDivElement | null>(null);

  const around = getContext<(() => boolean) | undefined>(coveredKey);
  const covered = $derived(around?.() ?? false);
  setContext(coveredKey, () => loading || covered);

  const size = $derived(sizeProp ?? defaults()?.size ?? "lg");
  const text = $derived(label ?? config.labels.loadingOverlay.label);
  // A name on a `<div>` without a role is not exposed.
  const named = $derived(rest["aria-label"] !== undefined || rest["aria-labelledby"] !== undefined);
  // The load this overlay shows by itself.
  const mine = $derived(loading && !covered);

  // What a server renders as loading is veiled from the start, with nothing to wait out.
  let veiled = $state(untrack(() => mine));
  // The veil came after the page did, and fades in.
  let late = $state(false);
  const presence = new Presence({ open: () => veiled, element: () => veil });
  const centered = centerInView(() => root);

  $effect((): (() => void) | undefined => {
    if (!mine) {
      untrack(() => {
        if (veiled && !loading && doneLabel !== undefined) announce(doneLabel);
        veiled = false;
      });
      return undefined;
    }
    if (untrack(() => veiled)) return undefined;
    const timer = setTimeout(() => {
      late = true;
      veiled = true;
      announce(untrack(() => text));
    }, spinnerDelay(root));
    return () => {
      clearTimeout(timer);
    };
  });

  let waiting: HTMLElement | null = null;

  // Focus inside content that stops taking it would fall to the page. It waits on the root.
  function park(): void {
    const active = document.activeElement;
    if (!root || !content || !(active instanceof HTMLElement) || !content.contains(active)) return;
    // A modal that was opened from inside stays in use, and keeps its focus.
    if (active.closest('[aria-modal="true"]')?.closest(":popover-open")) return;
    waiting = active;
    const region = root;
    if (!region.hasAttribute("tabindex")) {
      region.tabIndex = -1;
      const done = (): void => {
        region.removeAttribute("tabindex");
      };
      region.addEventListener("blur", done, { once: true });
    }
    region.focus({ preventScroll: true });
    if (DEV && !named) {
      console.warn(
        "[@privaty/ui] LoadingOverlay: focus waits on a region without a name while it loads. " +
          "Give it an aria-label or aria-labelledby.",
      );
    }
  }

  // Before the content is made inert, while focus is still where it was.
  $effect.pre(() => {
    if (loading) untrack(park);
  });

  $effect((): (() => void) | undefined => {
    if (!loading || !content) return undefined;
    // A popup that stayed open would be out of reach and still be painted.
    closePopupsIn(content);
    return holdRegion(content);
  });

  $effect(() => {
    if (loading) return;
    const target = waiting;
    waiting = null;
    if (!target || document.activeElement !== untrack(() => root)) return;
    if (target.isConnected && isFocusable(target)) target.focus({ preventScroll: true });
  });
</script>

<div
  data-ui="loading-overlay"
  role={named ? "group" : undefined}
  {...rest}
  bind:this={
    () => root,
    (node) => {
      root = node;
      ref = node;
    }
  }
  data-loading={loading ? "" : undefined}
  data-veiled={veiled ? "" : undefined}
  class={recipe.root(undefined, className)}
>
  <div
    bind:this={content}
    data-ui="loading-overlay.content"
    inert={loading}
    aria-busy={loading ? "true" : undefined}
    class={recipe.part("content", classes?.content)}
  >
    {@render children()}
  </div>
  {#if veiled || presence.present}
    <div
      bind:this={veil}
      data-ui="loading-overlay.veil"
      data-state={presence.state}
      data-late={late ? "" : undefined}
      class={recipe.part("veil", classes?.veil)}
    >
      <span
        data-ui="loading-overlay.spinner"
        class={recipe.part("spinner", classes?.spinner)}
        {@attach centered}
      >
        <Spinner aria-hidden="true" {size} />
      </span>
    </div>
  {/if}
  {#if loading}
    <span data-ui="loading-overlay.status" class={recipe.part("status", classes?.status)}>
      {text}
    </span>
  {/if}
</div>
