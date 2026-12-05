<script lang="ts">
  import { DEV } from "esm-env";
  import { untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { on } from "svelte/events";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import { focusQuietly, watchModality } from "../focus-scope/focus.js";
  import { tabStopsIn } from "../internal/focusable.js";
  import { exemptAttribute } from "../layers/modality.js";
  import { getUiViewport } from "../presentation/viewport.svelte.js";
  import { visibleFrame } from "../presentation/visible-frame.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { toasterRecipe } from "../theme/recipes.js";
  import ToastItem from "./toast-item.svelte";
  import { toastStore } from "./toast.js";
  import { toasterDefaultable, type ToasterProps } from "./types.js";

  let {
    placement: placementProp,
    maxVisible: maxVisibleProp,
    duration: durationProp,
    hotkey: hotkeyProp,
    content,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: ToasterProps = $props();

  const config = getUiConfig();
  const defaults = useDefaults("Toaster", toasterDefaultable);
  const recipe = useRecipe(toasterRecipe);
  const viewport = getUiViewport();
  const store = toastStore();
  let region = $state<HTMLElement | null>(null);

  const placement = $derived(placementProp ?? defaults()?.placement ?? "bottom-end");
  const duration = $derived(durationProp ?? defaults()?.duration ?? 5000);
  const hotkey = $derived(hotkeyProp === undefined ? (defaults()?.hotkey ?? "F8") : hotkeyProp);
  const limit = $derived(
    viewport.compact ? 1 : Math.max(1, maxVisibleProp ?? defaults()?.maxVisible ?? 3),
  );
  // The newest stands nearest the edge, and the page reads in the order it is seen.
  const shown = $derived(store?.shown ?? []);
  const ordered = $derived(placement.startsWith("top") ? shown.toReversed() : shown);

  // What stops the time of every toast: a pointer over the region or down on it, focus in
  // it, and a page that is not looked at.
  let hovered = $state(false);
  let within = $state(false);
  let held = $state(false);
  let away = $state(false);
  // Where focus was before it came into the region, to go back to.
  let origin: HTMLElement | null = null;

  $effect(() => {
    if (store) store.limit = limit;
  });

  // Counted without being read: an effect that reads what it writes runs again for it.
  $effect((): (() => void) | undefined => {
    if (!store) return undefined;
    const others = untrack(() => store.regions);
    store.regions = others + 1;
    if (DEV && others > 0) {
      console.warn("[@privaty/ui] Toaster: two are mounted. Keep one, in the root layout.");
    }
    watchModality();
    return () => {
      store.regions = untrack(() => store.regions) - 1;
      store.settle();
    };
  });

  // The top layer is in the order things were shown. A new toast is shown over whatever has
  // opened since the last one: the region is shown again for it.
  let newest = 0;
  $effect(() => {
    const last = shown.at(-1)?.key ?? 0;
    // A region that has emptied under a pointer hears of no leave until the pointer moves.
    if (shown.length === 0) hovered = false;
    if (last <= newest) return;
    newest = last;
    if (region?.matches(":popover-open") !== true) return;
    region.hidePopover();
    region.showPopover();
  });

  // A window that comes back may put focus somewhere else, and the region hears of no leave.
  $effect((): (() => void) | undefined => {
    if (!within) return undefined;
    return on(document, "focusin", ({ target }) => {
      if (target instanceof Node && region?.contains(target) !== true) within = false;
    });
  });

  $effect(() => {
    away = document.hidden;
    return on(document, "visibilitychange", () => {
      away = document.hidden;
    });
  });

  $effect((): (() => void) | undefined => {
    if (!held) return undefined;
    const release = (): void => {
      held = false;
    };
    const offs = ["pointerup", "pointercancel", "touchend", "touchcancel"].map((type) =>
      on(window, type, release),
    );
    return () => {
      for (const off of offs) off();
    };
  });

  // In the top layer for as long as it is mounted: the layers engine puts it back over each
  // modal that opens. What an on-screen keyboard covers is kept clear of.
  const stand: Attachment<HTMLElement> = (node) => {
    node.showPopover();
    const visual = window.visualViewport;
    const place = (): void => {
      const frame = visibleFrame();
      const top = frame.y - frame.originY;
      const bottom = document.documentElement.clientHeight - top - frame.height;
      node.style.setProperty("--ui-toaster-hidden-top", `${String(Math.max(0, top))}px`);
      node.style.setProperty("--ui-toaster-hidden-bottom", `${String(Math.max(0, bottom))}px`);
    };
    place();
    visual?.addEventListener("resize", place);
    visual?.addEventListener("scroll", place);
    return () => {
      visual?.removeEventListener("resize", place);
      visual?.removeEventListener("scroll", place);
      if (node.matches(":popover-open")) node.hidePopover();
    };
  };

  const toasts = (): HTMLElement[] => [
    ...(region?.querySelectorAll<HTMLElement>('[data-ui="toast"]:not([inert])') ?? []),
  ];

  function back(): void {
    const { activeElement } = document;
    if (origin?.isConnected === true) focusQuietly(origin);
    else if (activeElement instanceof HTMLElement) activeElement.blur();
    origin = null;
  }

  // A toast that leaves with the focus hands it to the one after it, else the one before,
  // else back to where it came from.
  function handOn(element: HTMLElement): void {
    if (!element.contains(document.activeElement)) return;
    const all = toasts();
    const others = all.filter((item) => item !== element);
    const next = others.at(Math.min(all.indexOf(element), others.length - 1));
    if (next) focusQuietly(next);
    else back();
  }

  // Each toast and what is in it, one after the other. Past either end is where focus was.
  function tab(event: KeyboardEvent): void {
    const order = toasts().flatMap((item) => [item].concat(tabStopsIn(item)));
    const at = order.findIndex((stop) => stop === document.activeElement);
    const next = at === -1 ? undefined : order[at + (event.shiftKey ? -1 : 1)];
    event.preventDefault();
    if (next) focusQuietly(next);
    else back();
  }

  function onkeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Tab") {
      tab(event);
      return;
    }
    if (event.key !== "Escape" || !(event.target instanceof Element)) return;
    const key = Number(event.target.closest<HTMLElement>('[data-ui="toast"]')?.dataset.toast);
    const entry = shown.find((other) => other.key === key && !other.leaving);
    if (!entry || entry.toast.dismissible === false) return;
    // The key is this toast's: a modal under it stays.
    event.preventDefault();
    store?.leave(entry.id, "escape");
  }

  // The key goes to the newest toast, and back from wherever in the region focus is.
  $effect((): (() => void) | undefined => {
    const key = hotkey;
    if (key === null) return undefined;
    return on(document, "keydown", (event) => {
      if (event.key !== key || event.defaultPrevented) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const latest = shown.findLast((entry) => !entry.leaving);
      const target = toasts().find((item) => item.dataset.toast === String(latest?.key));
      if (region?.contains(document.activeElement) === true) back();
      else if (target) focusQuietly(target);
      else return;
      event.preventDefault();
    });
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (the keys and the pointer are
     listened for on the region for every toast in it; what is pressed is a button) -->
<section
  data-ui="toaster"
  aria-label={config.labels.toast.region(hotkey)}
  {...rest}
  bind:this={
    () => region,
    (node) => {
      region = node;
      ref = node;
    }
  }
  popover="manual"
  aria-keyshortcuts={hotkey ?? undefined}
  data-placement={placement}
  {...{ [exemptAttribute]: "" }}
  class={recipe.root({ placement }, className)}
  {onkeydown}
  onfocusin={(event) => {
    const from = event.relatedTarget;
    if (!within) origin = from instanceof HTMLElement ? from : null;
    within = true;
  }}
  onfocusout={(event) => {
    const next = event.relatedTarget;
    // Focus that went away with the window has not left: it is here again when the window is.
    if (next === null && !document.hasFocus()) return;
    within = next instanceof Node && event.currentTarget.contains(next);
  }}
  onpointerenter={() => {
    hovered = true;
  }}
  onpointerleave={() => {
    hovered = false;
  }}
  onpointerdown={() => {
    held = true;
  }}
  {@attach stand}
>
  <ol data-ui="toaster.list" class={recipe.part("list", classes?.list)}>
    {#each ordered as entry (entry.key)}
      <ToastItem
        {entry}
        {placement}
        {duration}
        paused={hovered || within || held || away}
        {content}
        leave={(reason) => {
          store?.leave(entry.id, reason);
        }}
        onleaving={handOn}
        onexited={() => {
          store?.remove(entry.key);
        }}
      />
    {/each}
  </ol>
</section>
