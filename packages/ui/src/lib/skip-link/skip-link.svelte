<script lang="ts">
  import { DEV } from "esm-env";
  import { on } from "svelte/events";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import { isFocusable } from "../internal/focusable.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { pressableRecipe, skipLinkRecipe } from "../theme/recipes.js";
  import type { SkipLinkProps } from "./types.js";

  let {
    href: hrefProp,
    children,
    class: className,
    ref = $bindable(),
    ...rest
  }: SkipLinkProps = $props();

  const config = getUiConfig();
  // The component's own hold on its element. `ref` is the consumer's: left unbound, it is reset
  // whenever props spread onto the component change.
  let element = $state<HTMLAnchorElement | null>(null);

  const defaults = useDefaults("SkipLink", ["href"]);
  const recipe = useRecipe(pressableRecipe, skipLinkRecipe);

  const href = $derived(hrefProp ?? defaults()?.href ?? "#main");

  // Browsers differ in whether following a fragment link moves keyboard focus, and following it
  // adds the fragment to the address and the history. So the jump is made here instead.
  function skip(event: MouseEvent): void {
    const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey;
    if (!plain || event.defaultPrevented || !href.startsWith("#")) return;
    event.preventDefault();
    const id = decodeURIComponent(href.slice(1));
    const target = document.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    if (!target) {
      if (DEV) console.warn(`[@privaty/ui] SkipLink: no element matches "${href}".`);
      return;
    }
    if (!isFocusable(target)) {
      // Focusable from script without becoming a tab stop, and only for as long as it has focus.
      target.setAttribute("tabindex", "-1");
      target.addEventListener(
        "blur",
        () => {
          target.removeAttribute("tabindex");
        },
        { once: true },
      );
    }
    target.focus();
    target.scrollIntoView();
  }

  // Attached to the link itself and not delegated, so it has run before a router listening
  // further up decides what to do with the click.
  $effect(() => (element ? on(element, "click", skip) : undefined));
</script>

<a
  data-ui="skip-link"
  {href}
  {...rest}
  bind:this={
    () => element,
    (node) => {
      element = node;
      ref = node;
    }
  }
  class={recipe.root(undefined, className)}
>
  {#if children}{@render children()}{:else}{config.labels.skipLink.label}{/if}
</a>
