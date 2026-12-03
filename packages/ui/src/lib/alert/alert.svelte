<script lang="ts">
  import { DEV } from "esm-env";
  import { untrack } from "svelte";
  import { announce, pageHasSettled } from "../announcer/announcer.js";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import Icon from "../icon/icon.svelte";
  import Content from "../internal/content.svelte";
  import { tabStopAround } from "../internal/focusable.js";
  import { Presence } from "../presence/presence.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { alertRecipe, pressableRecipe } from "../theme/recipes.js";
  import type { IconSource } from "../types.js";
  import type { AlertProps } from "./types.js";

  let {
    tone: toneProp,
    variant: variantProp,
    title,
    children,
    icon,
    dismissible: dismissibleProp,
    politeness: politenessProp,
    open = $bindable(),
    onopenchange,
    actions,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: AlertProps = $props();

  const config = getUiConfig();
  // The component's own hold on its element. `ref` is the consumer's: left unbound, it is reset
  // whenever props spread onto the component change.
  let element = $state<HTMLDivElement | null>(null);

  const defaults = useDefaults("Alert", ["tone", "variant", "dismissible", "politeness"]);
  const recipe = useRecipe(alertRecipe);
  const pressable = useRecipe(pressableRecipe);

  const tone = $derived(toneProp ?? defaults()?.tone ?? "info");
  const variant = $derived(variantProp ?? defaults()?.variant ?? "soft");
  const dismissible = $derived(dismissibleProp ?? defaults()?.dismissible ?? false);
  const politeness = $derived(
    politenessProp ?? defaults()?.politeness ?? (tone === "critical" ? "assertive" : "polite"),
  );
  const shown = $derived(open ?? true);
  const presence = new Presence({ open: () => shown, element: () => element });

  // A height can only collapse from a length. The alert's own is written just before the
  // closed state is, and read back so that the browser takes it as where the way out starts.
  $effect.pre(() => {
    const closing = !shown;
    untrack(() => {
      if (!element) return;
      if (closing) {
        const { height } = element.getBoundingClientRect();
        element.style.setProperty("--ui-alert-height", `${String(height)}px`);
        void element.offsetHeight;
      } else {
        element.style.removeProperty("--ui-alert-height");
      }
    });
  });

  const toneIcon = $derived.by((): IconSource | undefined => {
    if (icon !== undefined) return icon ?? undefined;
    const statusIcons: Record<string, IconSource | undefined> = {
      info: config.icons.info,
      positive: config.icons.positive,
      warning: config.icons.warning,
      critical: config.icons.critical,
    };
    return statusIcons[tone];
  });

  let titleElement = $state<HTMLElement>();
  let bodyElement = $state<HTMLElement>();

  // An alert that is there when the page loads is read where it stands. One that appears later
  // is announced, and a live-region role of its own would not do that reliably.
  $effect(() => {
    if (!shown) return;
    untrack(() => {
      if (!pageHasSettled() || politeness === "off") return;
      const heading = titleElement?.textContent.trim() ?? "";
      const body = bodyElement?.textContent.trim() ?? "";
      const pause = heading === "" || body === "" || /[.!?:;…]$/u.test(heading) ? " " : ". ";
      announce(`${heading}${pause}${body}`.trim(), { politeness });
    });
  });

  function dismiss(): void {
    // Focus is never left on a removed element.
    const next = element?.contains(document.activeElement) ? tabStopAround(element) : undefined;
    open = false;
    onopenchange?.(false, { reason: "close-button" });
    // A function binding may have refused.
    if (open === false) next?.focus();
  }

  $effect(() => {
    if (DEV && title === undefined && children === undefined) {
      console.warn("[@privaty/ui] Alert: nothing to show. Give it a title, children, or both.");
    }
  });
</script>

{#if shown || presence.present}
  <div
    data-ui="alert"
    {...rest}
    bind:this={
      () => element,
      (node) => {
        element = node;
        ref = node;
      }
    }
    data-variant={variant}
    data-tone={tone}
    data-state={presence.state}
    inert={presence.leaving}
    class={recipe.root({ tone, variant }, className)}
  >
    {#if toneIcon}
      <span data-ui="alert.icon" class={recipe.part("icon", classes?.icon)}>
        <Icon icon={toneIcon} />
      </span>
    {/if}
    <div data-ui="alert.content" class={recipe.part("content", classes?.content)}>
      {#if title !== undefined}
        <div
          bind:this={titleElement}
          data-ui="alert.title"
          class={recipe.part("title", classes?.title)}
        >
          <Content value={title} />
        </div>
      {/if}
      {#if children}
        <div
          bind:this={bodyElement}
          data-ui="alert.body"
          class={recipe.part("body", classes?.body)}
        >
          {@render children()}
        </div>
      {/if}
      {#if actions}
        <div data-ui="alert.actions" class={recipe.part("actions", classes?.actions)}>
          {@render actions()}
        </div>
      {/if}
    </div>
    {#if dismissible}
      <button
        type="button"
        data-ui="alert.close"
        aria-label={config.labels.alert.close}
        class={pressable.root(undefined, recipe.part("close", classes?.close))}
        onclick={dismiss}
      >
        <Icon icon="close" />
      </button>
    {/if}
  </div>
{/if}
